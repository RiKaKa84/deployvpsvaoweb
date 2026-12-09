#!/bin/sh
# Khởi tạo MinIO bằng AWS CLI: tạo bucket, cho phép đọc công khai, nạp ảnh đại diện mặc định.
E=http://minio:9000
B="${BUCKETS:-dcomm}"
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
  aws --endpoint-url "$E" s3api head-bucket --bucket "$B" >/dev/null 2>&1 && break
  aws --endpoint-url "$E" s3api create-bucket --bucket "$B" >/dev/null 2>&1 && break
  echo "Đợi MinIO... ($i)"; sleep 3
done
cat > /tmp/policy.json <<JSON
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"AWS":["*"]},"Action":["s3:GetObject"],"Resource":["arn:aws:s3:::$B/*"]}]}
JSON
aws --endpoint-url "$E" s3api put-bucket-policy --bucket "$B" --policy file:///tmp/policy.json
aws --endpoint-url "$E" s3 cp /seed/defaultavatar.jpg "s3://$B/avatars/defaultavatar.jpg" --content-type image/jpeg
echo "MinIO ready: bucket $B, avatars/defaultavatar.jpg"
