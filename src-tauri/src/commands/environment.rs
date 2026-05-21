use crate::db::{models::{EnvVariable, Environment}, Db};
use crate::environments::service;
use crate::error::AppError;
use tauri::State;

#[tauri::command]
pub async fn get_environments(db: State<'_, Db>) -> Result<Vec<Environment>, AppError> {
    service::get_environments(&db).await
}

#[tauri::command]
pub async fn create_environment(name: String, db: State<'_, Db>) -> Result<Environment, AppError> {
    service::create_environment(&db, name).await
}

#[tauri::command]
pub async fn set_active_environment(id: Option<String>, db: State<'_, Db>) -> Result<(), AppError> {
    service::set_active_environment(&db, id).await
}

#[tauri::command]
pub async fn upsert_env_variable(env_id: String, variable: EnvVariable, db: State<'_, Db>) -> Result<EnvVariable, AppError> {
    service::upsert_env_variable(&db, env_id, variable).await
}
