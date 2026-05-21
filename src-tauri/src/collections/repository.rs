use crate::db::models::{AuthType, BodyType, Collection, HttpMethod, KeyValue, Request};
use crate::error::AppError;
use sqlx::{Row, SqlitePool};

pub async fn list_collections(pool: &SqlitePool) -> Result<Vec<Collection>, AppError> {
    let rows = sqlx::query(
        "SELECT id, name, description, parent_id, sort_order, created_at, updated_at FROM collections ORDER BY sort_order, name",
    )
    .fetch_all(pool)
    .await?;

    Ok(rows
        .into_iter()
        .map(|row| Collection {
            id: row.get("id"),
            name: row.get("name"),
            description: row.get("description"),
            parent_id: row.get("parent_id"),
            sort_order: row.get("sort_order"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect())
}

pub async fn insert_collection(pool: &SqlitePool, collection: &Collection) -> Result<(), AppError> {
    sqlx::query(
        "INSERT INTO collections (id, name, description, parent_id, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .bind(&collection.id)
    .bind(&collection.name)
    .bind(&collection.description)
    .bind(&collection.parent_id)
    .bind(collection.sort_order)
    .bind(collection.created_at)
    .bind(collection.updated_at)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn update_collection_name(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    updated_at: i64,
) -> Result<Collection, AppError> {
    sqlx::query("UPDATE collections SET name = ?, updated_at = ? WHERE id = ?")
        .bind(name)
        .bind(updated_at)
        .bind(id)
        .execute(pool)
        .await?;
    get_collection(pool, id).await
}

pub async fn update_collection_sort_order(
    pool: &SqlitePool,
    id: &str,
    sort_order: i64,
    updated_at: i64,
) -> Result<Collection, AppError> {
    sqlx::query("UPDATE collections SET sort_order = ?, updated_at = ? WHERE id = ?")
        .bind(sort_order)
        .bind(updated_at)
        .bind(id)
        .execute(pool)
        .await?;
    get_collection(pool, id).await
}

pub async fn get_collection(pool: &SqlitePool, id: &str) -> Result<Collection, AppError> {
    let row = sqlx::query(
        "SELECT id, name, description, parent_id, sort_order, created_at, updated_at FROM collections WHERE id = ?",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("collection {id}")))?;
    Ok(Collection {
        id: row.get("id"),
        name: row.get("name"),
        description: row.get("description"),
        parent_id: row.get("parent_id"),
        sort_order: row.get("sort_order"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

pub async fn delete_collection(pool: &SqlitePool, id: &str) -> Result<(), AppError> {
    sqlx::query("DELETE FROM collections WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn list_requests(
    pool: &SqlitePool,
    collection_id: &str,
) -> Result<Vec<Request>, AppError> {
    let rows = sqlx::query(
        "SELECT id, collection_id, name, method, url, headers, body_type, body, auth_type, auth_config, sort_order, created_at, updated_at FROM requests WHERE collection_id = ? ORDER BY sort_order, name",
    )
    .bind(collection_id)
    .fetch_all(pool)
    .await?;

    rows.into_iter().map(row_to_request).collect()
}

pub async fn get_request(pool: &SqlitePool, id: &str) -> Result<Request, AppError> {
    let row = sqlx::query(
        "SELECT id, collection_id, name, method, url, headers, body_type, body, auth_type, auth_config, sort_order, created_at, updated_at FROM requests WHERE id = ?",
    )
    .bind(id)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound(format!("request {id}")))?;

    row_to_request(row)
}

pub async fn upsert_request(pool: &SqlitePool, request: &Request) -> Result<(), AppError> {
    let headers = serde_json::to_string(&request.headers)?;
    let auth_config = serde_json::to_string(&request.auth_config)?;
    sqlx::query(
        "INSERT INTO requests (id, collection_id, name, method, url, headers, body_type, body, auth_type, auth_config, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET collection_id = excluded.collection_id, name = excluded.name, method = excluded.method, url = excluded.url, headers = excluded.headers, body_type = excluded.body_type, body = excluded.body, auth_type = excluded.auth_type, auth_config = excluded.auth_config, sort_order = excluded.sort_order, updated_at = excluded.updated_at",
    )
    .bind(&request.id)
    .bind(&request.collection_id)
    .bind(&request.name)
    .bind(method_to_string(&request.method))
    .bind(&request.url)
    .bind(headers)
    .bind(body_type_to_string(&request.body_type))
    .bind(&request.body)
    .bind(auth_type_to_string(&request.auth_type))
    .bind(auth_config)
    .bind(request.sort_order)
    .bind(request.created_at)
    .bind(request.updated_at)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_request(pool: &SqlitePool, id: &str) -> Result<(), AppError> {
    sqlx::query("DELETE FROM requests WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

fn row_to_request(row: sqlx::sqlite::SqliteRow) -> Result<Request, AppError> {
    let headers_json: String = row.get("headers");
    let auth_json: String = row.get("auth_config");
    Ok(Request {
        id: row.get("id"),
        collection_id: row.get("collection_id"),
        name: row.get("name"),
        method: parse_method(row.get::<String, _>("method").as_str())?,
        url: row.get("url"),
        headers: serde_json::from_str::<Vec<KeyValue>>(&headers_json)?,
        body_type: parse_body_type(row.get::<String, _>("body_type").as_str())?,
        body: row.get("body"),
        auth_type: parse_auth_type(row.get::<String, _>("auth_type").as_str())?,
        auth_config: serde_json::from_str(&auth_json)?,
        sort_order: row.get("sort_order"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

fn parse_method(value: &str) -> Result<HttpMethod, AppError> {
    match value {
        "GET" => Ok(HttpMethod::Get),
        "POST" => Ok(HttpMethod::Post),
        "PUT" => Ok(HttpMethod::Put),
        "PATCH" => Ok(HttpMethod::Patch),
        "DELETE" => Ok(HttpMethod::Delete),
        "HEAD" => Ok(HttpMethod::Head),
        "OPTIONS" => Ok(HttpMethod::Options),
        _ => Err(AppError::Validation(format!("unknown method {value}"))),
    }
}

fn parse_body_type(value: &str) -> Result<BodyType, AppError> {
    match value {
        "none" => Ok(BodyType::None),
        "json" => Ok(BodyType::Json),
        "form" => Ok(BodyType::Form),
        "multipart" => Ok(BodyType::Multipart),
        "raw" => Ok(BodyType::Raw),
        "binary" => Ok(BodyType::Binary),
        _ => Err(AppError::Validation(format!("unknown body type {value}"))),
    }
}

fn parse_auth_type(value: &str) -> Result<AuthType, AppError> {
    match value {
        "none" => Ok(AuthType::None),
        "bearer" => Ok(AuthType::Bearer),
        "basic" => Ok(AuthType::Basic),
        "apikey" => Ok(AuthType::ApiKey),
        "oauth2" => Ok(AuthType::OAuth2),
        _ => Err(AppError::Validation(format!("unknown auth type {value}"))),
    }
}

fn method_to_string(value: &HttpMethod) -> &'static str {
    match value {
        HttpMethod::Get => "GET",
        HttpMethod::Post => "POST",
        HttpMethod::Put => "PUT",
        HttpMethod::Patch => "PATCH",
        HttpMethod::Delete => "DELETE",
        HttpMethod::Head => "HEAD",
        HttpMethod::Options => "OPTIONS",
    }
}

fn body_type_to_string(value: &BodyType) -> &'static str {
    match value {
        BodyType::None => "none",
        BodyType::Json => "json",
        BodyType::Form => "form",
        BodyType::Multipart => "multipart",
        BodyType::Raw => "raw",
        BodyType::Binary => "binary",
    }
}

fn auth_type_to_string(value: &AuthType) -> &'static str {
    match value {
        AuthType::None => "none",
        AuthType::Bearer => "bearer",
        AuthType::Basic => "basic",
        AuthType::ApiKey => "apikey",
        AuthType::OAuth2 => "oauth2",
    }
}
