use crate::collections::service;
use crate::db::{
    models::{Collection, Request},
    Db,
};
use crate::error::AppError;
use tauri::State;

#[tauri::command]
pub async fn get_collections(db: State<'_, Db>) -> Result<Vec<Collection>, AppError> {
    service::get_collections(&db).await
}

#[tauri::command]
pub async fn create_collection(
    name: String,
    parent_id: Option<String>,
    db: State<'_, Db>,
) -> Result<Collection, AppError> {
    service::create_collection(&db, name, parent_id).await
}

#[tauri::command]
pub async fn update_collection(
    id: String,
    name: String,
    db: State<'_, Db>,
) -> Result<Collection, AppError> {
    service::update_collection(&db, id, name).await
}

#[tauri::command]
pub async fn move_collection(
    id: String,
    direction: String,
    db: State<'_, Db>,
) -> Result<Vec<Collection>, AppError> {
    service::move_collection(&db, id, direction).await
}

#[tauri::command]
pub async fn delete_collection(id: String, db: State<'_, Db>) -> Result<(), AppError> {
    service::delete_collection(&db, id).await
}

#[tauri::command]
pub async fn get_requests(
    collection_id: String,
    db: State<'_, Db>,
) -> Result<Vec<Request>, AppError> {
    service::get_requests(&db, collection_id).await
}

#[tauri::command]
pub async fn save_request(request: Request, db: State<'_, Db>) -> Result<Request, AppError> {
    service::save_request(&db, request).await
}

#[tauri::command]
pub async fn delete_request(id: String, db: State<'_, Db>) -> Result<(), AppError> {
    service::delete_request(&db, id).await
}
