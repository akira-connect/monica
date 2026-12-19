# Monica - Agent Instructions

## AWS Agent Toolkit

This project uses the **AWS Agent Toolkit** with the following skills installed:

| Skill            | Version | Purpose                                              |
| ---------------- | ------- | ---------------------------------------------------- |
| `aws-amplify`    | v3      | Amplify Gen 3 deployment, hosting, env vars, secrets |
| `amazon-bedrock` | v10     | Amazon Nova 2 Lite for prompt engineering            |

### MCP Server

Configured in `.mcp.json` using the SigV4 proxy method:

- Endpoint: `https://aws-mcp.us-east-1.api.aws/mcp`
- Region: `us-east-1`

### Skills Location

Skills are installed at `.aws-skills/`:

- `.aws-skills/aws-amplify/` - 99 files (SKILL.md + references/)
- `.aws-skills/amazon-bedrock/` - 48 files (SKILL.md + references/)

### How Skills Were Used

1. **aws-amplify** - Used to configure `amplify.jsonc`, deployment settings, environment variables, secrets management, and GitLab git connection for auto-deploy.
2. **amazon-bedrock** - Used to integrate Amazon Nova 2 Lite via Bedrock Converse API for product analysis and vibe-to-prompt translation in `src/lib/llms/bedrock.ts`.

## Project

Monica is a zero-effort AI product photography tool. Users upload a photo, pick a vibe/mood, and get every social media size instantly.

### Tech Stack

- Next.js 15 + React 19 + Tailwind CSS 4
- Amazon Bedrock (Nova 2 Lite) for prompt engineering
- Runway APIs for image generation
- AWS Amplify Gen 3 for hosting

### Deployment

- Hosting: AWS Amplify Gen 3

### Environment Variables (Amplify)

| Key                   | Type   | Description          |
| --------------------- | ------ | -------------------- |
| `AWS_REGION`          | plain  | Bedrock region       |
| `BEDROCK_MODEL_ID`    | plain  | Nova model ID        |
| `BEDROCK_TOKEN`       | secret | Bedrock Bearer token |
| `RUNWAYML_API_SECRET` | secret | Runway API key       |
