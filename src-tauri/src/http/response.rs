use crate::db::models::{FeroxResponse, KeyValue};
use crate::error::AppError;
use std::time::Instant;

pub async fn parse_response(
    response: reqwest::Response,
    started_at: Instant,
) -> Result<FeroxResponse, AppError> {
    let status = response.status();
    let headers = response
        .headers()
        .iter()
        .map(|(key, value)| KeyValue {
            key: key.to_string(),
            value: value.to_str().unwrap_or("").to_owned(),
            enabled: true,
            description: None,
        })
        .collect::<Vec<_>>();
    let body_bytes = response.bytes().await?;
    let body_size_bytes = body_bytes.len();
    let body = String::from_utf8_lossy(&body_bytes).to_string();
    let is_json = serde_json::from_str::<serde_json::Value>(&body).is_ok();

    Ok(FeroxResponse {
        status: status.as_u16(),
        status_text: status.canonical_reason().unwrap_or("").to_owned(),
        headers,
        body,
        body_size_bytes,
        duration_ms: started_at.elapsed().as_millis() as u64,
        is_json,
    })
}
