# HireTrack — Weekly Digest Lambda

## What it does

- Daily: scans `reminders` for rows whose `due_date` has passed and emails each one (then marks `sent = TRUE`).
- Sundays: computes per-user weekly stats and sends a digest email via AWS SES.

Both jobs are driven by a single EventBridge schedule that invokes this Lambda once a day.

## Build & deploy

```bash
cd infrastructure/lambda
npm install --omit=dev
npm run build         # produces weekly_digest.zip

aws lambda create-function \
  --function-name hiretrack-weekly-digest \
  --runtime nodejs20.x \
  --role arn:aws:iam::123456789012:role/hiretrack-lambda-role \
  --handler weekly_digest.handler \
  --zip-file fileb://weekly_digest.zip \
  --timeout 60 \
  --memory-size 256 \
  --environment "Variables={DATABASE_URL=...,SES_FROM_EMAIL=...,APP_URL=...,AWS_REGION=us-east-1}"

aws events put-rule \
  --name hiretrack-weekly-digest-daily \
  --schedule-expression "cron(0 14 * * ? *)"

aws lambda add-permission \
  --function-name hiretrack-weekly-digest \
  --statement-id hiretrack-weekly-digest-eventbridge \
  --action lambda:InvokeFunction \
  --principal events.amazonaws.com \
  --source-arn arn:aws:events:us-east-1:123456789012:rule/hiretrack-weekly-digest-daily

aws events put-targets \
  --rule hiretrack-weekly-digest-daily \
  --targets "Id"="1","Arn"="arn:aws:lambda:us-east-1:123456789012:function:hiretrack-weekly-digest"
```

## IAM permissions required

The Lambda's execution role needs:
- `ses:SendEmail` for the verified `SES_FROM_EMAIL` identity
- network access to the RDS instance (VPC config or RDS proxy)
- standard `AWSLambdaBasicExecutionRole` for CloudWatch Logs
