#!/usr/bin/env bash
# Copyright (c) 2026 Hemang Parmar
# HireTrack — production deploy script. Pulls latest images from ECR and rolls them out via docker compose.
#
# Usage (on the EC2 host, as root or with sudo):
#   IMAGE_TAG=sha-abc123 ECR_REGISTRY=123456789012.dkr.ecr.us-east-1.amazonaws.com bash deploy.sh
#
# Expected layout:
#   /opt/hiretrack/docker-compose.yml      (copy of docker/docker-compose.prod.yml)
#   /etc/hiretrack/.env.production         (production env file)

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/hiretrack}"
AWS_REGION="${AWS_REGION:-us-east-1}"
ECR_REGISTRY="${ECR_REGISTRY:?ECR_REGISTRY must be set}"
IMAGE_TAG="${IMAGE_TAG:-latest}"

log() { printf "\033[1;35m▶ %s\033[0m\n" "$*"; }

log "Authenticating against ECR ($ECR_REGISTRY) in $AWS_REGION"
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$ECR_REGISTRY"

log "Pulling images tagged '$IMAGE_TAG'"
docker pull "$ECR_REGISTRY/hiretrack-backend:$IMAGE_TAG"
docker pull "$ECR_REGISTRY/hiretrack-frontend:$IMAGE_TAG"

log "Rolling out docker compose stack at $APP_DIR"
cd "$APP_DIR"
export ECR_REGISTRY IMAGE_TAG
docker compose -f docker-compose.yml pull
docker compose -f docker-compose.yml up -d --remove-orphans

log "Pruning dangling images"
docker image prune -f

log "Verifying backend health"
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:4000/api/health >/dev/null; then
    log "Backend healthy"
    exit 0
  fi
  sleep 3
done
log "Backend did not become healthy in time"
exit 1
