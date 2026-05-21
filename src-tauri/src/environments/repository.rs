use crate::db::models::{EnvVariable, Environment};
use crate::error::AppError;
use sqlx::{Row, SqlitePool};

pub async fn list_environments(pool: &SqlitePool) -> Result<Vec<Environment>, AppError> {
    let env_rows = sqlx::query(
        "SELECT id, name, is_active, created_at, updated_at FROM environments ORDER BY name",
    )
    .fetch_all(pool)
    .await?;
    let mut environments = Vec::with_capacity(env_rows.len());
    for row in env_rows {
        let id: String = row.get("id");
        let variables = list_variables(pool, &id).await?;
        environments.push(Environment {
            id,
            name: row.get("name"),
            is_active: row.get::<i64, _>("is_active") == 1,
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
            variables,
        });
    }
    Ok(environments)
}

pub async fn insert_environment(
    pool: &SqlitePool,
    environment: &Environment,
) -> Result<(), AppError> {
    sqlx::query("INSERT INTO environments (id, name, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
        .bind(&environment.id)
        .bind(&environment.name)
        .bind(if environment.is_active { 1 } else { 0 })
        .bind(environment.created_at)
        .bind(environment.updated_at)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn update_environment_name(
    pool: &SqlitePool,
    id: &str,
    name: &str,
    updated_at: i64,
) -> Result<(), AppError> {
    sqlx::query("UPDATE environments SET name = ?, updated_at = ? WHERE id = ?")
        .bind(name)
        .bind(updated_at)
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn delete_environment(pool: &SqlitePool, id: &str) -> Result<(), AppError> {
    sqlx::query("DELETE FROM environments WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

pub async fn set_active_environment(pool: &SqlitePool, id: Option<&str>) -> Result<(), AppError> {
    let mut tx = pool.begin().await?;
    sqlx::query("UPDATE environments SET is_active = 0")
        .execute(&mut *tx)
        .await?;
    if let Some(id) = id {
        sqlx::query("UPDATE environments SET is_active = 1 WHERE id = ?")
            .bind(id)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    Ok(())
}

pub async fn upsert_variable(pool: &SqlitePool, variable: &EnvVariable) -> Result<(), AppError> {
    sqlx::query(
        "INSERT INTO env_variables (id, environment_id, key, value, is_secret, is_enabled)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET key = excluded.key, value = excluded.value, is_secret = excluded.is_secret, is_enabled = excluded.is_enabled",
    )
    .bind(&variable.id)
    .bind(&variable.environment_id)
    .bind(&variable.key)
    .bind(&variable.value)
    .bind(if variable.is_secret { 1 } else { 0 })
    .bind(if variable.is_enabled { 1 } else { 0 })
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn delete_variable(pool: &SqlitePool, id: &str) -> Result<(), AppError> {
    sqlx::query("DELETE FROM env_variables WHERE id = ?")
        .bind(id)
        .execute(pool)
        .await?;
    Ok(())
}

async fn list_variables(
    pool: &SqlitePool,
    environment_id: &str,
) -> Result<Vec<EnvVariable>, AppError> {
    let rows = sqlx::query(
        "SELECT id, environment_id, key, value, is_secret, is_enabled FROM env_variables WHERE environment_id = ? ORDER BY key",
    )
    .bind(environment_id)
    .fetch_all(pool)
    .await?;
    Ok(rows
        .into_iter()
        .map(|row| EnvVariable {
            id: row.get("id"),
            environment_id: row.get("environment_id"),
            key: row.get("key"),
            value: row.get("value"),
            is_secret: row.get::<i64, _>("is_secret") == 1,
            is_enabled: row.get::<i64, _>("is_enabled") == 1,
        })
        .collect())
}
