use crate::db::models::{BodyType, FeroxRequest, FeroxResponse, HttpMethod};
use crate::error::AppError;
use crate::http::{auth::{apply_auth, apply_url_auth}, response::parse_response};
use reqwest::{Method, Url};
use std::time::Instant;

pub async fn execute(client: &reqwest::Client, request: FeroxRequest) -> Result<FeroxResponse, AppError> {
    if request.url.trim().is_empty() {
        return Err(AppError::Validation("request URL is required".to_owned()));
    }

    let method = to_reqwest_method(&request.method);
    let url = Url::parse(request.url.trim())
        .map_err(|err| AppError::Validation(format!("invalid request URL: {err}")))?;
    let url = apply_url_auth(url, &request)?;
    let mut builder = client.request(method, url);

    for header in request.headers.iter().filter(|header| header.enabled) {
        if !header.key.trim().is_empty() {
            builder = builder.header(header.key.trim(), header.value.as_str());
        }
    }

    builder = apply_auth(builder, &request)?;
    builder = match request.body_type {
        BodyType::None | BodyType::Binary => builder,
        BodyType::Json => builder
            .header(reqwest::header::CONTENT_TYPE, "application/json")
            .body(request.body.unwrap_or_default()),
        BodyType::Form | BodyType::Raw => builder.body(request.body.unwrap_or_default()),
    };

    let started_at = Instant::now();
    let response = builder.send().await?;
    parse_response(response, started_at).await
}

fn to_reqwest_method(method: &HttpMethod) -> Method {
    match method {
        HttpMethod::Get => Method::GET,
        HttpMethod::Post => Method::POST,
        HttpMethod::Put => Method::PUT,
        HttpMethod::Patch => Method::PATCH,
        HttpMethod::Delete => Method::DELETE,
        HttpMethod::Head => Method::HEAD,
        HttpMethod::Options => Method::OPTIONS,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::models::{AuthType, BodyType};

    #[tokio::test]
    async fn sends_get_to_httpbin() {
        let client = crate::http::client::build_http_client().unwrap();
        let request = FeroxRequest {
            method: HttpMethod::Get,
            url: "https://httpbin.org/get".to_owned(),
            headers: Vec::new(),
            body_type: BodyType::None,
            body: None,
            auth_type: AuthType::None,
            auth_config: serde_json::json!({}),
        };

        let response = execute(&client, request).await.unwrap();
        assert_eq!(response.status, 200);
    }
}
