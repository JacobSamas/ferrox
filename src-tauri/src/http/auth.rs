use crate::db::models::{AuthType, FeroxRequest};
use crate::error::AppError;
use reqwest::{RequestBuilder, Url};

pub fn apply_auth(
    builder: RequestBuilder,
    request: &FeroxRequest,
) -> Result<RequestBuilder, AppError> {
    match request.auth_type {
        AuthType::None => Ok(builder),
        AuthType::OAuth2 => {
            let token = string_field(&request.auth_config, "token")?;
            Ok(builder.bearer_auth(token))
        }
        AuthType::Bearer => {
            let token = string_field(&request.auth_config, "token")?;
            Ok(builder.bearer_auth(token))
        }
        AuthType::Basic => {
            let username = string_field(&request.auth_config, "username")?;
            let password = string_field(&request.auth_config, "password")?;
            Ok(builder.basic_auth(username, Some(password)))
        }
        AuthType::ApiKey => {
            let key = string_field(&request.auth_config, "key")?;
            let value = string_field(&request.auth_config, "value")?;
            let placement = optional_string_field(&request.auth_config, "in")
                .unwrap_or_else(|| "header".to_owned());
            if placement == "query" {
                Ok(builder)
            } else {
                Ok(builder.header(key, value))
            }
        }
    }
}

pub fn apply_url_auth(mut url: Url, request: &FeroxRequest) -> Result<Url, AppError> {
    if request.auth_type != AuthType::ApiKey {
        return Ok(url);
    }

    let placement =
        optional_string_field(&request.auth_config, "in").unwrap_or_else(|| "header".to_owned());
    if placement != "query" {
        return Ok(url);
    }

    let key = string_field(&request.auth_config, "key")?;
    let value = string_field(&request.auth_config, "value")?;
    url.query_pairs_mut().append_pair(&key, &value);
    Ok(url)
}

pub fn string_field(config: &serde_json::Value, field: &str) -> Result<String, AppError> {
    config
        .get(field)
        .and_then(serde_json::Value::as_str)
        .map(ToOwned::to_owned)
        .ok_or_else(|| AppError::Validation(format!("missing auth field `{field}`")))
}

fn optional_string_field(config: &serde_json::Value, field: &str) -> Option<String> {
    config
        .get(field)
        .and_then(serde_json::Value::as_str)
        .map(ToOwned::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::models::{BodyType, HttpMethod};

    #[test]
    fn appends_api_key_to_query_when_configured() {
        let request = FeroxRequest {
            method: HttpMethod::Get,
            url: "https://api.example.com/users?active=true".to_owned(),
            headers: Vec::new(),
            body_type: BodyType::None,
            body: None,
            auth_type: AuthType::ApiKey,
            auth_config: serde_json::json!({
                "in": "query",
                "key": "api_key",
                "value": "secret"
            }),
        };

        let url = apply_url_auth(Url::parse(&request.url).unwrap(), &request).unwrap();

        assert_eq!(
            url.as_str(),
            "https://api.example.com/users?active=true&api_key=secret"
        );
    }
}
