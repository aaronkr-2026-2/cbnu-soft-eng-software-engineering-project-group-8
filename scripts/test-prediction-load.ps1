# Compatible with Windows PowerShell 5.1 and PowerShell 7.
# Sends one request per virtual user; this is a burst, not sustained load.
[CmdletBinding()]
param(
    [string]$Url = 'http://localhost:5004/api/prediction/predict',
    [ValidateRange(1, 100)]
    [int]$Users = 10,
    [ValidateRange(1, 600)]
    [int]$TimeoutSec = 70,
    [string]$CsvPath
)

$ErrorActionPreference = 'Stop'
$target = [uri]$Url
if (-not $target.IsAbsoluteUri -or $target.Scheme -notin @('http', 'https')) {
    throw 'Url must be an absolute HTTP or HTTPS address.'
}

# Fixed sample from the first row of student-por.csv.
# G1, G2 and G3 are outputs, so they must not be submitted.
$body = @'
{
  "school": "GP", "sex": "F", "age": 18, "address": "U",
  "famsize": "GT3", "Pstatus": "A", "Medu": 4, "Fedu": 4,
  "Mjob": "at_home", "Fjob": "teacher", "reason": "course",
  "guardian": "mother", "traveltime": 2, "studytime": 2,
  "failures": 0, "schoolsup": "yes", "famsup": "no", "paid": "no",
  "activities": "no", "nursery": "yes", "higher": "yes",
  "internet": "no", "romantic": "no", "famrel": 4, "freetime": 3,
  "goout": 4, "Dalc": 1, "Walc": 1, "health": 3, "absences": 4
}
'@

$jobs = @()
Write-Host "Sending $Users requests to $Url (timeout: ${TimeoutSec}s)."
Write-Host 'Jobs start close together, not at exactly the same instant.'

try {
    $jobs = @(foreach ($id in 1..$Users) {
        Start-Job -ArgumentList $id, $Url, $body, $TimeoutSec -ScriptBlock {
            param($requestId, $endpoint, $json, $timeout)
            $ErrorActionPreference = 'Stop'
            $status = 0
            $detail = ''
            $success = $false
            $timer = [System.Diagnostics.Stopwatch]::StartNew()
            try {
                $response = Invoke-WebRequest -Uri $endpoint -Method Post `
                    -ContentType 'application/json' -Body $json `
                    -UseBasicParsing -TimeoutSec $timeout
                $status = [int]$response.StatusCode
                $result = $response.Content | ConvertFrom-Json
                if ($status -eq 200 -and $null -ne $result.predicted_grade) {
                    $success = $true
                } else {
                    $detail = 'Response did not contain a successful prediction.'
                }
            } catch {
                if ($_.Exception.Response) {
                    $status = [int]$_.Exception.Response.StatusCode
                }
                $detail = $_.ErrorDetails.Message
                if (-not $detail) { $detail = $_.Exception.Message }
            } finally {
                $timer.Stop()
            }

            [pscustomobject]@{
                Request = $requestId
                Status = $status
                Success = $success
                Seconds = [math]::Round($timer.Elapsed.TotalSeconds, 2)
                Detail = $detail
            }
        }
    })

    $jobs | Wait-Job | Out-Null
    $results = @($jobs | Receive-Job | Sort-Object Request |
        Select-Object Request, Status, Success, Seconds, Detail)

    $results | Format-Table Request, Status, Seconds -AutoSize | Out-Host
    $passed = @($results | Where-Object { $_.Success }).Count
    Write-Host "Successful: $passed / $Users"
    if ($results.Count -gt 0) {
        $times = $results | Measure-Object Seconds -Average -Maximum
        Write-Host ('Average: {0:N2}s | Maximum: {1:N2}s' -f $times.Average, $times.Maximum)
    }
    Write-Host 'Status 0 means no HTTP response (for example, connection failure or timeout).'

    $failures = @($results | Where-Object { -not $_.Success })
    if ($failures.Count -gt 0) {
        $failures | Format-List Request, Status, Detail | Out-Host
    }
    if ($results.Count -ne $Users) {
        Write-Warning "Only $($results.Count) of $Users jobs returned a result."
    }
    if ($CsvPath) {
        if (Test-Path -LiteralPath $CsvPath) {
            throw "CSV file already exists: $CsvPath. Choose another filename."
        }
        $results | Export-Csv -LiteralPath $CsvPath -NoTypeInformation -Encoding UTF8 -NoClobber
        Write-Host "Saved results to $CsvPath"
    }
} finally {
    # Only clean up jobs started by this invocation.
    foreach ($job in $jobs) {
        if ($job.State -in @('Running', 'NotStarted', 'Blocked')) {
            $job | Stop-Job -ErrorAction SilentlyContinue
        }
        $job | Remove-Job -Force -ErrorAction SilentlyContinue
    }
}
