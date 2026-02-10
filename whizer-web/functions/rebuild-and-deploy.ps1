# Clean rebuild and deployment script for Firebase Functions

Write-Host "=== Starting Clean Rebuild and Deploy ===" -ForegroundColor Cyan

# Step 1: Clean old build
Write-Host "`n[1/4] Cleaning old build..." -ForegroundColor Yellow
if (Test-Path lib) {
    Remove-Item -Recurse -Force lib
    Write-Host "  ✓ Deleted old lib/ folder" -ForegroundColor Green
} else {
    Write-Host "  ℹ No lib/ folder to clean" -ForegroundColor Gray
}

# Step 2: Rebuild TypeScript
Write-Host "`n[2/4] Compiling TypeScript..." -ForegroundColor Yellow
npx tsc

if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ TypeScript compiled successfully" -ForegroundColor Green
    
    # Verify the build
    if (Test-Path "lib\index.js") {
        $content = Get-Content "lib\index.js" -Raw
        if ($content -match 'app\.use\("/api"') {
            Write-Host "  ✓ Express Router detected in build" -ForegroundColor Green
        } else {
            Write-Host "  ⚠ WARNING: app.use('/api') not found in lib/index.js" -ForegroundColor Red
            Write-Host "  The build may not contain the Express Router code!" -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "  ✗ lib/index.js not created" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "  ✗ TypeScript compilation failed" -ForegroundColor Red
    exit 1
}

# Step 3: Deploy to Firebase
Write-Host "`n[3/4] Deploying to Firebase..." -ForegroundColor Yellow
Set-Location ..
firebase deploy --only functions

if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ Deployment successful" -ForegroundColor Green
} else {
    Write-Host "  ✗ Deployment failed" -ForegroundColor Red
    exit 1
}

# Step 4: Verify deployment
Write-Host "`n[4/4] Deployment Summary" -ForegroundColor Yellow
Write-Host "  Check Firebase Console: https://console.firebase.google.com/project/whizer-3d6a5/functions" -ForegroundColor Cyan
Write-Host "  You should see a single 'api' function, NOT separate transcribeAudio/parseIntent functions" -ForegroundColor Cyan
Write-Host "`n=== Deployment Complete ===" -ForegroundColor Green
Write-Host "Test your app at: https://whizer-3d6a5.web.app" -ForegroundColor Cyan
