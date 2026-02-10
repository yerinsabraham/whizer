# Secrets Management Guide

This project uses **Firebase Secret Manager** to securely store sensitive API keys and credentials. Secrets are never committed to the repository.

## Overview

All sensitive credentials are stored in Firebase Secret Manager and automatically injected into Firebase Functions at runtime. This ensures:
- ✅ No secrets in version control
- ✅ Secure credential rotation
- ✅ Environment-specific configurations
- ✅ Compliance with security best practices

## Required Secrets

### 1. OPENAI_API_KEY
- **Purpose**: Powers AI intent parsing and voice transcription
- **Provider**: OpenAI (https://platform.openai.com/api-keys)
- **Format**: `sk-proj-...`

### 2. PAYSTACK_SECRET_KEY
- **Purpose**: Process payments and transfers
- **Provider**: Paystack (https://dashboard.paystack.com/#/settings/developer)
- **Format**: `sk_test_...` (test) or `sk_live_...` (production)

## Setup Instructions

### Prerequisites
1. Firebase CLI installed (`npm install -g firebase-tools`)
2. Logged in to Firebase (`firebase login`)
3. Project selected (`firebase use whizer-3d6a5`)

### Setting Secrets

#### Using Firebase CLI (Recommended)

```bash
cd whizer-web

# Set OpenAI API Key
firebase functions:secrets:set OPENAI_API_KEY
# When prompted, paste your OpenAI API key

# Set Paystack Secret Key
firebase functions:secrets:set PAYSTACK_SECRET_KEY
# When prompted, paste your Paystack secret key
```

#### Using PowerShell (Alternative)

```powershell
cd whizer-web

# Set OpenAI API Key
Write-Output 'your-openai-key-here' | firebase functions:secrets:set OPENAI_API_KEY

# Set Paystack Secret Key
Write-Output 'your-paystack-secret-here' | firebase functions:secrets:set PAYSTACK_SECRET_KEY
```

### Verifying Secrets

List all configured secrets:
```bash
firebase functions:secrets:access --list
```

View a specific secret value (use cautiously):
```bash
firebase functions:secrets:access OPENAI_API_KEY
```

## Deploying Functions

After setting or updating secrets, deploy your functions:

```bash
cd whizer-web
firebase deploy --only functions
```

The deployment will automatically:
- Grant functions access to the secrets
- Inject secret values at runtime
- Update function configurations

## Local Development

For local development, create a `.env.local` file:

```bash
cd whizer-web
cp .env.example .env.local
```

Edit `.env.local` and add public configuration only:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=whizer-3d6a5.firebaseapp.com
# ... other public config

NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_...
```

**IMPORTANT**: Never add secret keys to `.env.local` - use Firebase Functions for backend operations that require secrets.

## Security Best Practices

### ✅ DO:
- Store all sensitive keys in Firebase Secret Manager
- Use test credentials during development
- Rotate secrets regularly (every 3-6 months)
- Use different secrets for staging and production
- Review secret access logs in Firebase Console

### ❌ DON'T:
- Commit secrets to version control
- Share secrets via email or Slack
- Use production secrets in development
- Hard-code API keys in source code
- Store secrets in `.env` files tracked by git

## Rotating Secrets

To update a secret:

```bash
# Create new version of secret
firebase functions:secrets:set OPENAI_API_KEY

# Deploy functions to use new version
firebase deploy --only functions

# Destroy old version (optional)
firebase functions:secrets:destroy OPENAI_API_KEY.1
```

## Common Issues

### Issue: "Secret not found"
**Solution**: Ensure you've set the secret using `firebase functions:secrets:set`

### Issue: "Insufficient permissions"
**Solution**: Verify your Firebase account has "Cloud Functions Admin" role

### Issue: Functions using stale secret version
**Solution**: Redeploy functions with `firebase deploy --only functions`

### Issue: "Secret value is empty"
**Solution**: The secret value cannot be empty. Provide a valid key when setting.

## Environment Variables Reference

### Public (Safe to commit)
- `NEXT_PUBLIC_FIREBASE_*` - Firebase configuration
- `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` - Paystack public key
- `NEXT_PUBLIC_API_URL` - API endpoint URL

### Private (Firebase Secret Manager only)
- `OPENAI_API_KEY` - Never commit
- `PAYSTACK_SECRET_KEY` - Never commit
- `FLW_SECRET_KEY` (if using Flutterwave) - Never commit

## Additional Resources

- [Firebase Secret Manager Documentation](https://firebase.google.com/docs/functions/config-env#secret-manager)
- [OpenAI API Keys](https://platform.openai.com/api-keys)
- [Paystack API Keys](https://dashboard.paystack.com/#/settings/developer)
- [Security Best Practices](https://firebase.google.com/docs/rules/best-practices)

## Support

If you encounter issues with secrets management:
1. Check the Firebase Console > Functions > Secrets
2. Review function logs for authentication errors
3. Verify IAM permissions in Google Cloud Console
4. Contact the development team

---

**Last Updated**: February 10, 2026  
**Maintained By**: Whizer Development Team
