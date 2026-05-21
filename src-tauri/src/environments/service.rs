use crate::db::{
    models::{EnvVariable, Environment},
    Db,
};
use crate::environments::repository;
use crate::error::AppError;
use uuid::Uuid;

pub async fn get_environments(db: &Db) -> Result<Vec<Environment>, AppError> {
    repository::list_environments(db.pool()).await
}

pub async fn create_environment(db: &Db, name: String) -> Result<Environment, AppError> {
    if name.trim().is_empty() {
        return Err(AppError::Validation(
            "environment name is required".to_owned(),
        ));
    }
    let now = now_seconds();
    let environment = Environment {
        id: Uuid::new_v4().to_string(),
        name: name.trim().to_owned(),
        is_active: false,
        created_at: now,
        updated_at: now,
        variables: Vec::new(),
    };
    repository::insert_environment(db.pool(), &environment).await?;
    Ok(environment)
}

pub async fn update_environment(db: &Db, id: String, name: String) -> Result<(), AppError> {
    if name.trim().is_empty() {
        return Err(AppError::Validation(
            "environment name is required".to_owned(),
        ));
    }
    repository::update_environment_name(db.pool(), &id, name.trim(), now_seconds()).await
}

pub async fn delete_environment(db: &Db, id: String) -> Result<(), AppError> {
    repository::delete_environment(db.pool(), &id).await
}

pub async fn set_active_environment(db: &Db, id: Option<String>) -> Result<(), AppError> {
    repository::set_active_environment(db.pool(), id.as_deref()).await
}

pub async fn upsert_env_variable(
    db: &Db,
    env_id: String,
    mut variable: EnvVariable,
) -> Result<EnvVariable, AppError> {
    if variable.key.trim().is_empty() {
        return Err(AppError::Validation(
            "environment variable key is required".to_owned(),
        ));
    }
    if variable.id.trim().is_empty() {
        variable.id = Uuid::new_v4().to_string();
    }
    variable.environment_id = env_id;
    repository::upsert_variable(db.pool(), &variable).await?;
    Ok(variable)
}

pub async fn delete_env_variable(db: &Db, id: String) -> Result<(), AppError> {
    repository::delete_variable(db.pool(), &id).await
}

fn now_seconds() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}
