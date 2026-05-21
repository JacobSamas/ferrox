use crate::db::{models::{FeroxRequest, FeroxResponse}, Db};
use crate::error::AppError;
use crate::{history, http};
use tauri::State;

#[tauri::command]
pub async fn execute_request(
    request: FeroxRequest,
    env_id: Option<String>,
    db: State<'_, Db>,
    client: State<'_, reqwest::Client>,
) -> Result<FeroxResponse, AppError> {
    let _ = env_id;
    let response = http::executor::execute(&client, request.clone()).await?;
    history::service::record_execution(&db, &request, Some(&response)).await?;
    Ok(response)
}
