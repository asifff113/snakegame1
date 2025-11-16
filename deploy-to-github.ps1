# PowerShell script to deploy Snake Game to GitHub
Write-Host "Starting GitHub deployment..." -ForegroundColor Green

# Check if git is initialized
if (-not (Test-Path .git)) {
    Write-Host "Initializing git repository..." -ForegroundColor Yellow
    git init
}

# Add all files
Write-Host "Adding files..." -ForegroundColor Yellow
git add .

# Commit changes
Write-Host "Committing changes..." -ForegroundColor Yellow
git commit -m "Initial commit: Modern Snake Game with advanced features" 2>&1 | Out-Null

# Set branch to main
Write-Host "Setting branch to main..." -ForegroundColor Yellow
git branch -M main 2>&1 | Out-Null

# Add remote (remove if exists, then add)
Write-Host "Configuring remote repository..." -ForegroundColor Yellow
git remote remove origin 2>&1 | Out-Null
git remote add origin https://github.com/asifff113/snakegame1.git

# Push to GitHub
Write-Host "Pushing to GitHub..." -ForegroundColor Yellow
Write-Host "You may need to enter your GitHub credentials..." -ForegroundColor Cyan
git push -u origin main

Write-Host "`nDeployment complete!" -ForegroundColor Green
Write-Host "Repository: https://github.com/asifff113/snakegame1" -ForegroundColor Cyan

