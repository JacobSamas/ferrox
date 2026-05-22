use crate::db::{models::HistoryEntry, Db};
use crate::error::AppError;
use crate::history::service;
use tauri::State;

#[tauri::command]
pub async fn get_history(
    limit: Option<i64>,
    db: State<'_, Db>,
) -> Result<Vec<HistoryEntry>, AppError> {
    service::get_history(&db, limit).await
}

#[tauri::command]
pub async fn clear_history(db: State<'_, Db>) -> Result<(), AppError> {
    service::clear_history(&db).await
}

#[tauri::command]
pub async fn delete_history_entry(id: String, db: State<'_, Db>) -> Result<(), AppError> {
    service::delete_history_entry(&db, &id).await
}

#[tauri::command]
pub async fn prune_history(retention_days: i64, db: State<'_, Db>) -> Result<(), AppError> {
    service::prune_history(&db, retention_days).await
}
