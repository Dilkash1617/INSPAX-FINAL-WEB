<?php
header('Content-Type: application/json; charset=utf-8');
function fail($message,$code=400){http_response_code($code);echo json_encode(['ok'=>false,'message'=>$message]);exit;}
if($_SERVER['REQUEST_METHOD']!=='POST')fail('POST required',405);
if ((int)($_SERVER['CONTENT_LENGTH']??0)>8*1024*1024) fail('Request too large',413);
if (empty($_POST) && !empty($_SERVER['CONTENT_LENGTH'])) fail('Empty or oversized request',400);
$fields=['name','company','email','phone','industry','service','location','scope'];$body="INSPAX enquiry\n\n";
foreach($fields as $key){$v=$_POST[$key]??'';if(!is_string($v)||strlen($v)>4000)fail('Invalid field');if(in_array($key,['name','company','email','industry','service'])&&trim($v)==='')fail('Required field missing');$body.=ucfirst($key).': '.$v."\n";}
$email=$_POST['email'];if(!filter_var($email,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$email))fail('Invalid email');
$boundary=bin2hex(random_bytes(20));$headers="From: INSPAX Website <info@inspax.in>\r\nReply-To: $email\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"$boundary\"";
$message="--$boundary\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n".chunk_split(base64_encode($body));
$f=$_FILES['document']??null;if($f&&$f['error']!==UPLOAD_ERR_NO_FILE){if($f['error']!==UPLOAD_ERR_OK||$f['size']>5242880||!is_uploaded_file($f['tmp_name']))fail('Invalid attachment');$ext=strtolower(pathinfo($f['name'],PATHINFO_EXTENSION));$allowed=['pdf'=>['application/pdf'],'jpg'=>['image/jpeg'],'jpeg'=>['image/jpeg'],'png'=>['image/png'],'docx'=>['application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],'xlsx'=>['application/zip','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']];$mime=(new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);if(!isset($allowed[$ext])||!in_array($mime,$allowed[$ext],true))fail('Unsupported attachment');$name='supporting-document.'.$ext;$message.="--$boundary\r\nContent-Type: $mime; name=\"$name\"\r\nContent-Disposition: attachment; filename=\"$name\"\r\nContent-Transfer-Encoding: base64\r\n\r\n".chunk_split(base64_encode(file_get_contents($f['tmp_name'])));}
$message.="--$boundary--\r\n";if(!@mail('info@inspax.in','INSPAX website enquiry',$message,$headers))fail('Mail transport unavailable',503);echo json_encode(['ok'=>true]);
