use crate::collections::repository;
use crate::db::{models::{Collection, Request}, Db};
use crate::error::AppError;
use uuid::Uuid;

pub async fn get_collections(db: &Db) -> Result<Vec<Collection>, AppError> {
    repository::list_collections(db.pool()).await
}

pub async fn create_collection(db: &Db, name: String, parent_id: Option<String>) -> Result<Collection, AppError> {
    if name.trim().is_empty() {
        return Err(AppError::Validation("collection name is required".to_owned()));
    }
    let now = now_seconds();
    let collection = Collection {
        id: Uuid::new_v4().to_string(),
        name: name.trim().to_owned(),
        description: None,
        parent_id,
        sort_order: 0,
        created_at: now,
        updated_at: now,
    };
    repository::insert_collection(db.pool(), &collection).await?;
    Ok(collection)
}

pub async fn update_collection(db: &Db, id: String, name: String) -> Result<Collection, AppError> {
    if name.trim().is_empty() {
        return Err(AppError::Validation("collection name is required".to_owned()));
    }
    repository::update_collection_name(db.pool(), &id, name.trim(), now_seconds()).await
}

pub async fn delete_collection(db: &Db, id: String) -> Result<(), AppError> {
    repository::delete_collection(db.pool(), &id).await
}

pub async fn get_requests(db: &Db, collection_id: String) -> Result<Vec<Request>, AppError> {
    repository::list_requests(db.pool(), &collection_id).await
}

pub async fn save_request(db: &Db, mut request: Request) -> Result<Request, AppError> {
    let now = now_seconds();
    if request.id.trim().is_empty() {
        request.id = Uuid::new_v4().to_string();
        request.created_at = now;
    }
    request.updated_at = now;
    repository::upsert_request(db.pool(), &request).await?;
    Ok(request)
}

pub async fn delete_request(db: &Db, id: String) -> Result<(), AppError> {
    repository::delete_request(db.pool(), &id).await
}

fn now_seconds() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}
