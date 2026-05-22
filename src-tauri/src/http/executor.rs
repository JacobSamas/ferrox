use crate::db::models::{BodyType, FeroxRequest, FeroxResponse, HttpMethod, KeyValue};
use crate::error::AppError;
use crate::http::{
    auth::{apply_auth, apply_url_auth},
    response::parse_response,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use reqwest::{Method, Url};
use std::time::Instant;

const FORM_FILE_DESCRIPTION_PREFIX: &str = "ferrox:file:";

pub async fn execute(
    client: &reqwest::Client,
    request: FeroxRequest,
) -> Result<FeroxResponse, AppError> {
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
        BodyType::None => builder,
        BodyType::Json => builder
            .header(reqwest::header::CONTENT_TYPE, "application/json")
            .body(request.body.unwrap_or_default()),
        BodyType::Form => builder
            .header(
                reqwest::header::CONTENT_TYPE,
                "application/x-www-form-urlencoded",
            )
            .body(encode_form_body(request.body.as_deref())?),
        BodyType::Multipart => builder.multipart(build_multipart_body(request.body.as_deref())?),
        BodyType::Raw => builder.body(request.body.unwrap_or_default()),
        BodyType::Binary => builder.body(decode_binary_body(request.body.as_deref())?),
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

fn build_multipart_body(body: Option<&str>) -> Result<reqwest::multipart::Form, AppError> {
    let fields = parse_body_fields(body);
    let mut form = reqwest::multipart::Form::new();
    for field in fields {
        if field.enabled && !field.key.trim().is_empty() {
            form = match multipart_file_name(&field) {
                Some(file_name) => form.part(
                    field.key.trim().to_owned(),
                    reqwest::multipart::Part::bytes(decode_binary_body(Some(&field.value))?)
                        .file_name(file_name),
                ),
                None => form.text(field.key.trim().to_owned(), field.value),
            };
        }
    }
    Ok(form)
}

fn encode_form_body(body: Option<&str>) -> Result<String, AppError> {
    let Some(body) = body.filter(|value| !value.trim().is_empty()) else {
        return Ok(String::new());
    };

    let fields = match serde_json::from_str::<Vec<KeyValue>>(body) {
        Ok(fields) => fields,
        Err(_) => return Ok(body.to_owned()),
    };

    let mut url = Url::parse("https://ferrox.local/")
        .map_err(|err| AppError::Validation(format!("failed to initialize form encoder: {err}")))?;
    {
        let mut pairs = url.query_pairs_mut();
        for field in fields {
            if field.enabled && !field.key.trim().is_empty() {
                pairs.append_pair(field.key.trim(), &field.value);
            }
        }
    }
    Ok(url.query().unwrap_or_default().to_owned())
}

fn decode_binary_body(body: Option<&str>) -> Result<Vec<u8>, AppError> {
    let Some(body) = body.filter(|value| !value.trim().is_empty()) else {
        return Ok(Vec::new());
    };

    STANDARD
        .decode(body.trim())
        .map_err(|err| AppError::Validation(format!("binary request body must be base64: {err}")))
}

fn multipart_file_name(field: &KeyValue) -> Option<String> {
    field
        .description
        .as_deref()
        .and_then(|description| description.strip_prefix(FORM_FILE_DESCRIPTION_PREFIX))
        .map(|file_name| {
            if file_name.is_empty() {
                "upload".to_owned()
            } else {
                file_name.to_owned()
            }
        })
}

fn parse_body_fields(body: Option<&str>) -> Vec<KeyValue> {
    let Some(body) = body.filter(|value| !value.trim().is_empty()) else {
        return Vec::new();
    };

    match serde_json::from_str::<Vec<KeyValue>>(body) {
        Ok(fields) => fields,
        Err(_) => parse_url_encoded_fields(body),
    }
}

fn parse_url_encoded_fields(body: &str) -> Vec<KeyValue> {
    Url::parse(&format!("https://ferrox.local/?{body}"))
        .map(|url| {
            url.query_pairs()
                .map(|(key, value)| KeyValue {
                    key: key.into_owned(),
                    value: value.into_owned(),
                    enabled: true,
                    description: None,
                })
                .collect()
        })
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::models::{AuthType, BodyType};
    use std::{
        io::{Read, Write},
        net::{TcpListener, TcpStream},
        thread,
    };

    #[tokio::test]
    #[ignore = "requires external network access to httpbin.org"]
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

    #[tokio::test]
    async fn retains_cookies_between_requests() {
        let server = CookieTestServer::start();
        let client = crate::http::client::build_http_client().unwrap();

        let first_response = execute(&client, test_get_request(server.url("/set")))
            .await
            .unwrap();
        let second_response = execute(&client, test_get_request(server.url("/echo")))
            .await
            .unwrap();

        server.join();
        assert_eq!(first_response.status, 200);
        assert_eq!(second_response.status, 200);
        assert_eq!(second_response.body, "session=abc123");
    }

    #[test]
    fn encodes_form_body_from_key_value_rows() {
        let body = serde_json::json!([
            { "key": "email", "value": "dev@example.com", "enabled": true, "description": null },
            { "key": "ignored", "value": "nope", "enabled": false, "description": null },
            { "key": "space value", "value": "hello world", "enabled": true, "description": null }
        ])
        .to_string();

        let encoded = encode_form_body(Some(&body)).unwrap();

        assert_eq!(encoded, "email=dev%40example.com&space+value=hello+world");
    }

    #[test]
    fn parses_url_encoded_body_fields() {
        let fields = parse_body_fields(Some("email=dev%40example.com&name=Ferrox"));

        assert_eq!(fields[0].key, "email");
        assert_eq!(fields[0].value, "dev@example.com");
        assert_eq!(fields[1].key, "name");
        assert_eq!(fields[1].value, "Ferrox");
    }

    #[test]
    fn detects_multipart_file_fields() {
        let field = KeyValue {
            key: "avatar".to_owned(),
            value: "AAEC".to_owned(),
            enabled: true,
            description: Some("ferrox:file:avatar.png".to_owned()),
        };

        assert_eq!(multipart_file_name(&field).as_deref(), Some("avatar.png"));
    }

    #[test]
    fn decodes_binary_request_body_from_base64() {
        let body = decode_binary_body(Some("AJ+Slg==")).unwrap();

        assert_eq!(body, vec![0, 159, 146, 150]);
    }

    #[test]
    fn decodes_empty_binary_request_body() {
        assert_eq!(decode_binary_body(None).unwrap(), Vec::<u8>::new());
        assert_eq!(decode_binary_body(Some("   ")).unwrap(), Vec::<u8>::new());
    }

    #[test]
    fn rejects_invalid_binary_request_body() {
        let error = decode_binary_body(Some("not-base64")).unwrap_err();

        assert!(matches!(error, AppError::Validation(message) if message.contains("base64")));
    }

    fn test_get_request(url: String) -> FeroxRequest {
        FeroxRequest {
            method: HttpMethod::Get,
            url,
            headers: Vec::new(),
            body_type: BodyType::None,
            body: None,
            auth_type: AuthType::None,
            auth_config: serde_json::json!({}),
        }
    }

    struct CookieTestServer {
        address: String,
        handle: thread::JoinHandle<()>,
    }

    impl CookieTestServer {
        fn start() -> Self {
            let listener = TcpListener::bind("127.0.0.1:0").unwrap();
            let address = format!("localhost:{}", listener.local_addr().unwrap().port());
            let handle = thread::spawn(move || {
                for request_index in 0..2 {
                    let (mut stream, _) = listener.accept().unwrap();
                    let request = read_request(&mut stream);
                    let body = if request_index == 0 {
                        ""
                    } else {
                        request
                            .lines()
                            .find_map(|line| {
                                let (name, value) = line.split_once(": ")?;
                                name.eq_ignore_ascii_case("cookie").then_some(value)
                            })
                            .unwrap_or("")
                    };
                    let set_cookie = if request_index == 0 {
                        "Set-Cookie: session=abc123; Path=/; HttpOnly\r\n"
                    } else {
                        ""
                    };
                    let response = format!(
                        "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n{}\
                         \r\n{}",
                        body.len(),
                        set_cookie,
                        body
                    );
                    stream.write_all(response.as_bytes()).unwrap();
                }
            });

            Self { address, handle }
        }

        fn url(&self, path: &str) -> String {
            format!("http://{}{}", self.address, path)
        }

        fn join(self) {
            self.handle.join().unwrap();
        }
    }

    fn read_request(stream: &mut TcpStream) -> String {
        let mut request = Vec::new();
        let mut buffer = [0; 1024];
        loop {
            let read = stream.read(&mut buffer).unwrap();
            if read == 0 {
                break;
            }
            request.extend_from_slice(&buffer[..read]);
            if request.windows(4).any(|window| window == b"\r\n\r\n") {
                break;
            }
        }
        String::from_utf8_lossy(&request).to_string()
    }
}
