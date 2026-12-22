$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot '..\.env'

$securePassword = Read-Host -Prompt 'Enter the roamledger_app password' -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

if ([string]::IsNullOrWhiteSpace($password)) {
    throw 'The database password cannot be empty.'
}

$node = (Get-Command node.exe).Source
$testScript = Join-Path $PSScriptRoot 'test-db-password.mjs'
$startInfo = [Diagnostics.ProcessStartInfo]::new()
$startInfo.FileName = $node
$startInfo.Arguments = "--input-type=module `"$testScript`""
$startInfo.RedirectStandardInput = $true
$startInfo.RedirectStandardOutput = $true
$startInfo.RedirectStandardError = $true
$startInfo.UseShellExecute = $false

$mysqlProcess = [Diagnostics.Process]::Start($startInfo)
$mysqlProcess.StandardInput.WriteLine($password)
$mysqlProcess.StandardInput.Close()
$mysqlProcess.StandardOutput.ReadToEnd() | Out-Null
$validationError = $mysqlProcess.StandardError.ReadToEnd()
$mysqlProcess.WaitForExit()

if ($mysqlProcess.ExitCode -ne 0) {
    throw "Application-user MySQL test failed. The password was not saved. $validationError"
}

$lines = Get-Content -LiteralPath $envFile
$quotedPassword = ConvertTo-Json -Compress -InputObject $password
$updatedLines = $lines | ForEach-Object {
    if ($_ -match '^DB_PASSWORD=') {
        "DB_PASSWORD=$quotedPassword"
    }
    else {
        $_
    }
}

Set-Content -LiteralPath $envFile -Value $updatedLines -Encoding utf8
Write-Output 'DB_PASSWORD updated in backend/.env'
