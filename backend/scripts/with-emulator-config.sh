#!/bin/sh
set -eu

credentials_file="${EMULATOR_CREDENTIALS_FILE:-/aws-emulator/9297/emulator_credentials}"
state_file="${AWS_EMULATOR_STATE_FILE:-/aws-emulator-state/sqs-queue-url}"

if [ ! -r "$credentials_file" ]; then
  printf '%s\n' "AWS Emulator credentials are unavailable: $credentials_file" >&2
  exit 1
fi

AWS_ACCESS_KEY_ID="$(awk -F ' *= *' '$1 == "aws_access_key_id" { print $2; exit }' "$credentials_file")"
AWS_SECRET_ACCESS_KEY="$(awk -F ' *= *' '$1 == "aws_secret_access_key" { print $2; exit }' "$credentials_file")"
if [ -z "$AWS_ACCESS_KEY_ID" ] || [ -z "$AWS_SECRET_ACCESS_KEY" ]; then
  printf '%s\n' "AWS Emulator credentials file is incomplete" >&2
  exit 1
fi
export AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY

if [ "${AWS_EMULATOR_INITIALIZER:-0}" != "1" ] && [ -z "${SQS_QUEUE_URL:-}" ]; then
  if [ ! -r "$state_file" ]; then
    printf '%s\n' "AWS Emulator SQS queue URL is unavailable: $state_file" >&2
    exit 1
  fi
  SQS_QUEUE_URL="$(cat "$state_file")"
  if [ -z "$SQS_QUEUE_URL" ]; then
    printf '%s\n' "AWS Emulator SQS queue URL is empty" >&2
    exit 1
  fi
  export SQS_QUEUE_URL
fi

exec "$@"
