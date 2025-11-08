# Script para generar claves secretas para Vercel

Write-Host "🔐 Generando claves secretas para tu proyecto..." -ForegroundColor Cyan
Write-Host ""

# Generar UPDATE_API_KEY
$updateApiKey = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
Write-Host "UPDATE_API_KEY:" -ForegroundColor Yellow
Write-Host $updateApiKey -ForegroundColor Green
Write-Host ""

# Generar CRON_SECRET
$cronSecret = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
Write-Host "CRON_SECRET:" -ForegroundColor Yellow
Write-Host $cronSecret -ForegroundColor Green
Write-Host ""

Write-Host "📋 Copia estas claves a las variables de entorno de Vercel" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  IMPORTANTE: Guarda estas claves en un lugar seguro!" -ForegroundColor Red
Write-Host "   No las compartas ni las subas a GitHub" -ForegroundColor Red
