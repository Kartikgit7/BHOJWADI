Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'e:\kartik\bhojwadi\backend'; npm start"
Start-Sleep -Seconds 2
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'e:\kartik\bhojwadi\frontend'; npm run dev"
Write-Host "Bhojwadi Masale launched!" -ForegroundColor Green
Write-Host "Storefront: http://localhost:5173"
Write-Host "Admin Panel: http://localhost:5173/admin"
Write-Host "Backend API: http://localhost:4000"
