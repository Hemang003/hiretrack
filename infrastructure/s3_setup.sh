#!/usr/bin/env bash
# Copyright (c) 2026 Hemang Parmar
# HireTrack — one-time S3 setup. Idempotent.
#
# Creates the upload bucket, enables encryption + versioning, and blocks public
# access. Buckets in AWS are globally unique — set S3_BUCKET to a name no one
# else owns.

set -euo pipefail

BUCKET="${S3_BUCKET:?S3_BUCKET must be set}"
REGION="${AWS_REGION:-us-east-1}"

log() { printf "\033[1;35m▶ %s\033[0m\n" "$*"; }

log "Creating S3 bucket s3://$BUCKET in $REGION"
if [[ "$REGION" == "us-east-1" ]]; then
  aws s3api create-bucket --bucket "$BUCKET" --region "$REGION" || true
else
  aws s3api create-bucket \
    --bucket "$BUCKET" \
    --region "$REGION" \
    --create-bucket-configuration LocationConstraint="$REGION" || true
fi

log "Enabling default encryption (AES256)"
aws s3api put-bucket-encryption --bucket "$BUCKET" --server-side-encryption-configuration '{
  "Rules": [{ "ApplyServerSideEncryptionByDefault": { "SSEAlgorithm": "AES256" } }]
}'

log "Blocking all public access"
aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

log "Enabling versioning"
aws s3api put-bucket-versioning --bucket "$BUCKET" --versioning-configuration Status=Enabled

log "Applying lifecycle rule to abort incomplete multipart uploads after 7 days"
aws s3api put-bucket-lifecycle-configuration --bucket "$BUCKET" --lifecycle-configuration '{
  "Rules": [{
    "ID": "abort-incomplete-multipart",
    "Status": "Enabled",
    "Filter": { "Prefix": "" },
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 }
  }]
}'

log "Configuring CORS (so the SPA can show presigned previews)"
aws s3api put-bucket-cors --bucket "$BUCKET" --cors-configuration '{
  "CORSRules": [{
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET","PUT","POST","HEAD"],
    "AllowedOrigins": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }]
}'

log "Done. Bucket ready: s3://$BUCKET"
