use crate::db::models::{FeroxResponse, KeyValue, ResponseBodyEncoding};
use crate::error::AppError;
use base64::{engine::general_purpose::STANDARD, Engine};
use reqwest::header::CONTENT_TYPE;
use std::time::Instant;

pub async fn parse_response(
    response: reqwest::Response,
    started_at: Instant,
) -> Result<FeroxResponse, AppError> {
    let status = response.status();
    let content_type = response
        .headers()
        .get(CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .map(str::to_owned);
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
    let (body, body_encoding) = parse_body(body_bytes.as_ref(), content_type.as_deref());
    let is_json = serde_json::from_str::<serde_json::Value>(&body).is_ok();

    Ok(FeroxResponse {
        status: status.as_u16(),
        status_text: status.canonical_reason().unwrap_or("").to_owned(),
        headers,
        body,
        body_encoding,
        body_size_bytes,
        duration_ms: started_at.elapsed().as_millis() as u64,
        is_json,
    })
}

fn parse_body(bytes: &[u8], content_type: Option<&str>) -> (String, ResponseBodyEncoding) {
    if is_binary_content_type(content_type) {
        return (STANDARD.encode(bytes), ResponseBodyEncoding::Base64);
    }

    match std::str::from_utf8(bytes) {
        Ok(body) => (body.to_owned(), ResponseBodyEncoding::Text),
        Err(_) => (STANDARD.encode(bytes), ResponseBodyEncoding::Base64),
    }
}

fn is_binary_content_type(content_type: Option<&str>) -> bool {
    let Some(content_type) = content_type.map(|value| value.to_ascii_lowercase()) else {
        return false;
    };
    let mime = content_type.split(';').next().unwrap_or("").trim();

    mime.starts_with("image/")
        || mime.starts_with("audio/")
        || mime.starts_with("video/")
        || matches!(
            mime,
            "application/octet-stream"
                | "application/pdf"
                | "application/zip"
                | "application/gzip"
                | "application/x-tar"
                | "application/x-7z-compressed"
                | "application/vnd.rar"
        )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn preserves_binary_body_as_base64() {
        let (body, encoding) = parse_body(&[0, 159, 146, 150], Some("application/octet-stream"));

        assert!(matches!(encoding, ResponseBodyEncoding::Base64));
        assert_eq!(body, "AJ+Slg==");
    }

    #[test]
    fn preserves_text_body_as_text() {
        let (body, encoding) = parse_body(br#"{"ok":true}"#, Some("application/json"));

        assert!(matches!(encoding, ResponseBodyEncoding::Text));
        assert_eq!(body, r#"{"ok":true}"#);
    }
}
