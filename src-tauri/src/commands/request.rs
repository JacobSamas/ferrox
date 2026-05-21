use crate::db::{
    models::{FeroxRequest, FeroxResponse},
    Db,
};
use crate::error::AppError;
use crate::{history, http};
use tauri::State;

#[tauri::command]
pub async fn execute_request(
    request: FeroxRequest,
    env_id: Option<String>,
    request_id: Option<String>,
    db: State<'_, Db>,
    client: State<'_, reqwest::Client>,
) -> Result<FeroxResponse, AppError> {
    let _ = env_id;
    match http::executor::execute(&client, request.clone()).await {
        Ok(response) => {
            history::service::record_execution(
                &db,
                request_id.as_deref(),
                &request,
                Some(&response),
            )
            .await?;
            Ok(response)
        }
        Err(error) => {
            history::service::record_execution(&db, request_id.as_deref(), &request, None).await?;
            Err(error)
        }
    }
}
