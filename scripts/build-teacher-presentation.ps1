param(
    [string] $DesktopEvidence = 'Desktop acceptance has not been verified.',
    [string] $PackageEvidence = 'The installer lifecycle has not been verified.',
    [string] $AutomatedEvidence = 'See the test report for the automated check results.'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $projectRoot 'docs/teacher'
$preview = Join-Path $projectRoot '.tori-cache/teacher-preview'
$toriOfficeTemp = Join-Path $env:TEMP ('Tori-teacher-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $dest, $preview, $toriOfficeTemp -Force | Out-Null
$screenshots = Join-Path $dest 'evidence'
$homeScreen = Get-ChildItem -LiteralPath $screenshots -Recurse -Filter 'english-repaired.png' -ErrorAction SilentlyContinue | Select-Object -First 1
$practice = Get-ChildItem -LiteralPath $screenshots -Recurse -Filter 'pashto-error-dark.png' -ErrorAction SilentlyContinue | Select-Object -First 1
$results = Get-ChildItem -LiteralPath $screenshots -Recurse -Filter 'dari-error-contrast.png' -ErrorAction SilentlyContinue | Select-Object -First 1

function Rgb([int] $red, [int] $green, [int] $blue) {
    return $red + $green * 256 + $blue * 65536
}
$dark = Rgb 22 42 33
$paper = Rgb 245 247 236
$ink = Rgb 32 55 43
$muted = Rgb 78 104 91
$lime = Rgb 221 241 138

function Add-Box($slide, [string] $text, [float] $left, [float] $top, [float] $width, [float] $height,
                 [int] $size, [int] $color, [bool] $bold = $false) {
    $shape = $slide.Shapes.AddTextbox(1, $left, $top, $width, $height)
    $shape.TextFrame.MarginLeft = 0
    $shape.TextFrame.MarginRight = 0
    $shape.TextFrame.MarginTop = 0
    $shape.TextFrame.MarginBottom = 0
    $shape.TextFrame.WordWrap = -1
    $shape.TextFrame.TextRange.Text = $text
    $shape.TextFrame.TextRange.Font.Name = 'Aptos'
    $shape.TextFrame.TextRange.Font.Size = $size
    $shape.TextFrame.TextRange.Font.Color.RGB = $color
    $shape.TextFrame.TextRange.Font.Bold = $(if ($bold) { -1 } else { 0 })
    return $shape
}

function New-Slide($deck, [string] $title, [string[]] $lines, $image = $null) {
    $slide = $deck.Slides.Add($deck.Slides.Count + 1, 12)
    $slide.FollowMasterBackground = 0
    $slide.Background.Fill.ForeColor.RGB = $paper
    Add-Box $slide $title 58 58 840 64 34 $ink $true | Out-Null
    $leftWidth = if ($image) { 318 } else { 810 }
    for ($index = 0; $index -lt $lines.Count; $index++) {
        Add-Box $slide $lines[$index] 58 (152 + 93 * $index) $leftWidth 85 20 $muted | Out-Null
    }
    if ($image) {
        $picture = $slide.Shapes.AddPicture($image.FullName, 0, -1, 405, 151, -1, -1)
        $picture.LockAspectRatio = -1
        $picture.Width = 490
        if ($picture.Height -gt 326) { $picture.Height = 326 }
        $picture.AlternativeText = $title + ' in the Windows verification build'
    }
    return $slide
}

$powerpoint = New-Object -ComObject PowerPoint.Application
$deck = $null
try {
    $deck = $powerpoint.Presentations.Add(0)
    $deck.PageSetup.SlideWidth = 960
    $deck.PageSetup.SlideHeight = 540
    $cover = $deck.Slides.Add(1, 12)
    $cover.FollowMasterBackground = 0
    $cover.Background.Fill.ForeColor.RGB = $dark
    Add-Box $cover 'Tori | توري' 62 122 780 113 65 $lime $true | Out-Null
    Add-Box $cover 'Offline desktop typing tutor 1.1' 65 248 810 57 34 $paper | Out-Null
    Add-Box $cover 'Baryalai Khushal · Kabul University' 65 407 780 45 21 $paper | Out-Null
    New-Slide $deck 'Learner need' @('Use a physical keyboard in English, Pashto and Dari.', 'Continue learning without internet access.', 'Keep practice results in local profiles.') $homeScreen | Out-Null
    New-Slide $deck 'Six units in each language' @('At least 60 guided lessons and six cumulative checkpoints per language.', 'Thirty original standalone passages per language.', 'Placement and Continue guide progress while later units stay open.') | Out-Null
    $architecture = New-Slide $deck 'Desktop architecture' @()
    $labels = @('React and typing engine', 'Sandboxed preload', 'Electron main', 'SQLite and local files')
    for ($index = 0; $index -lt $labels.Count; $index++) {
        $x = 56 + 224 * $index
        $node = $architecture.Shapes.AddShape(5, $x, 212, 178, 98)
        $node.Fill.ForeColor.RGB = $dark
        $node.Line.Visible = 0
        $node.TextFrame.TextRange.Text = $labels[$index]
        $node.TextFrame.TextRange.Font.Name = 'Aptos'
        $node.TextFrame.TextRange.Font.Size = 19
        $node.TextFrame.TextRange.Font.Color.RGB = $paper
        $node.TextFrame.TextRange.ParagraphFormat.Alignment = 2
        if ($index -lt $labels.Count - 1) {
            $arrow = $architecture.Shapes.AddLine(($x + 183), 261, ($x + 219), 261)
            $arrow.Line.ForeColor.RGB = $muted
            $arrow.Line.EndArrowheadStyle = 3
        }
    }
    New-Slide $deck 'Visible errors and native Backspace' @('Retain the wrong glyph and underline it. Shade its target word.', 'Backspace edits the native buffer once.', 'Keep Arabic-script joins intact while marking errors.') $practice | Out-Null
    New-Slide $deck 'Unicode and scoring' @('NFC graphemes preserve Pashto letter distinctions and the Dari half-space.', 'WPM uses correct retained units and active minutes.', 'Accuracy keeps each incorrect attempt after repair.') | Out-Null
    New-Slide $deck 'Feedback and targeted review' @('Choose character correction, a word boundary gate, or keep typing.', 'Set original key, error and completion cues or mute them.', 'Review a recent substitution and try a fresh example.') $results | Out-Null
    New-Slide $deck 'Local data and recovery' @('Write the result and awarded milestones together.', 'Keep unique session IDs for retry safety.', 'Validate backup records before replacing data.') | Out-Null
    New-Slide $deck 'Verification evidence' @($AutomatedEvidence, $DesktopEvidence, $PackageEvidence) | Out-Null
    New-Slide $deck 'Independent release checks' @('Review Pashto and Dari text with native readers.', 'Check physical Windows layouts, display scaling and keyboard access.', 'Record teacher acceptance before distribution.') | Out-Null
    New-Slide $deck 'Live demonstration' @('Preview the three cues in Settings.', 'Type cax for cat dog, erase x, and finish the word.', 'Open the targeted drill or browse the six course units.') | Out-Null
    $slideOutput = Join-Path $toriOfficeTemp 'Tori-teacher-presentation.pptx'
    $deck.SaveAs($slideOutput, 24)
    Copy-Item -LiteralPath $slideOutput -Destination $dest -Force
    $deck.Export($toriOfficeTemp, 'PNG', 1280, 720)
    Get-ChildItem -LiteralPath $toriOfficeTemp -Filter '*.PNG' | Copy-Item -Destination $preview -Force
    Write-Output "Saved $($deck.Slides.Count) slides and exported review images."
} finally {
    if ($deck) { $deck.Close() }
}
