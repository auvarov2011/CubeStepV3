$ErrorActionPreference = "Stop"

$studio = $PSScriptRoot

if (!$studio) {
    $studio = Join-Path ([Environment]::GetFolderPath("Desktop")) "CubeStep\studio"
}

$project = Split-Path $studio -Parent
$site = Join-Path $project "website-v3"
$dataFile = Join-Path $studio "data\products.json"

function Write-Utf8 {
    param(
        [string]$Path,
        [string]$Content
    )

    $folder = Split-Path $Path -Parent

    New-Item -ItemType Directory -Force -Path $folder | Out-Null

    [System.IO.File]::WriteAllText(
        $Path,
        $Content,
        [System.Text.UTF8Encoding]::new($false)
    )
}

function Escape-Html {
    param([string]$Text)

    return [System.Net.WebUtility]::HtmlEncode($Text)
}

function Test-LavaLink {
    param([string]$Link)

    try {
        $uri = [System.Uri]$Link

        return (
            $uri.IsAbsoluteUri -and
            $uri.Scheme -eq "https" -and
            !$uri.UserInfo -and
            (
                $uri.Host -eq "lava.top" -or
                $uri.Host.EndsWith(".lava.top")
            ) -and
            $uri.AbsolutePath -match '^/products/[^/]+'
        )
    }
    catch {
        return $false
    }
}

Write-Host ""
Write-Host "CubeStep Studio 3.0" -ForegroundColor Cyan
Write-Host "Building website..." -ForegroundColor Cyan

$data = Get-Content -LiteralPath $dataFile -Raw -Encoding UTF8 |
    ConvertFrom-Json

if (!$data.products) {
    throw "Products list is empty."
}

$allIds = @{}

foreach ($p in $data.products) {

    if ($p.id -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$') {
        throw "Invalid product ID: $($p.id)"
    }

    if ($allIds.ContainsKey($p.id)) {
        throw "Duplicate product ID: $($p.id)"
    }

    $allIds[$p.id] = $p

    if ($p.color -notmatch '^#[0-9a-fA-F]{6}$') {
        throw "Invalid product color: $($p.id)"
    }

    if ($p.status -notin @("available","coming","planned","hidden")) {
        throw "Invalid status: $($p.id)"
    }

    if ($p.price -lt 0 -or $null -eq $p.price) {
        throw "Invalid price: $($p.id)"
    }

    if ($p.status -eq "available") {
        if (!(Test-LavaLink $p.paymentUrl)) {
            throw "Invalid Lava link: $($p.id)"
        }
    }

    foreach ($image in $p.preview) {
        if ($image -notmatch '^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$') {
            throw "Invalid preview image: $image"
        }
    }
}

$products = @(
    $data.products | Where-Object {
        $_.status -ne "hidden"
    }
)

foreach ($p in $products) {
    if ($p.category -eq "bundle") {

        if (!$p.includes) {
            throw "Empty bundle: $($p.id)"
        }

        if (@($p.includes | Select-Object -Unique).Count -ne @($p.includes).Count) {
            throw "Duplicate bundle items: $($p.id)"
        }

        foreach ($id in $p.includes) {
            $item = $allIds[$id]

            if (!$item -or $item.category -eq "bundle") {
                throw "Invalid bundle member: $id"
            }

            if (
                $p.status -eq "available" -and
                $item.status -ne "available"
            ) {
                throw "Bundle contains unavailable product: $id"
            }
        }
    }
}

$brand = Escape-Html $data.brand
$slogan = Escape-Html $data.slogan

$styleSource = Join-Path $studio "templates\style.css"
$scriptSource = Join-Path $studio "templates\app.js"

Copy-Item $styleSource "$site\css\style.css" -Force
Copy-Item $scriptSource "$site\js\app.js" -Force

# CUBESTEP_VISUAL_31

Copy-Item "$studio\templates\models.js" "$site\js\models.js" -Force
Copy-Item "$studio\templates\visual.js" "$site\js\visual.js" -Force
Copy-Item "$studio\templates\visual.css" "$site\css\visual.css" -Force

Write-Host "Visual 3.1 modules installed." -ForegroundColor Cyan

# CUBESTEP_AMBIENT_32

Copy-Item "$studio\templates\ambient.css" "$site\css\ambient.css" -Force
Copy-Item "$studio\templates\ambient.js" "$site\js\ambient.js" -Force

# CUBESTEP_TOOLS_34

$toolAssets = @(
    @{ From = "tools.css"; To = "css\tools.css" },
    @{ From = "scramble.js"; To = "js\scramble.js" },
    @{ From = "stats.js"; To = "js\stats.js" },
    @{ From = "timer.js"; To = "js\timer.js" },
    @{ From = "algorithms.js"; To = "js\algorithms.js" }
)

foreach ($asset in $toolAssets) {
    $source = Join-Path $studio ("templates\" + $asset.From)

    if (Test-Path $source) {
        Copy-Item $source (Join-Path $site $asset.To) -Force
    }
}

Write-Host "Ambient Design 3.4 installed." -ForegroundColor Cyan

Write-Host "Tools 3.4 installed." -ForegroundColor Cyan

function New-Page {
    param(
        [string]$Title,
        [string]$Content,
        [string]$Prefix
    )

    $safeTitle = Escape-Html $Title

    return @"
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>$safeTitle — $brand</title>
<meta name="description" content="Пошаговые инструкции по сборке головоломок. Обучение с нуля.">
<link rel="stylesheet" href="${Prefix}css/style.css">
<script defer src="${Prefix}js/app.js"></script>
<link rel="stylesheet" href="${Prefix}css/visual.css?v=31">
<script defer src="${Prefix}js/models.js?v=31"></script>
<script defer src="${Prefix}js/visual.js?v=31"></script>
<link rel="stylesheet" href="${Prefix}css/ambient.css?v=34">
<script defer src="${Prefix}js/ambient.js?v=34"></script>
<link rel="stylesheet" href="${Prefix}css/tools.css?v=34">
</head>
<body>

<header class="header">
  <a class="logo" href="${Prefix}index.html">
    $brand<span>.</span>
  </a>

  <nav>
    <a href="${Prefix}index.html">Главная</a>
    <a href="${Prefix}catalog/index.html">Каталог</a>
    <a href="${Prefix}timer/index.html">Таймер</a>
    <a href="${Prefix}algorithms/index.html">Формулы</a>
  </nav>

  <button id="theme" aria-label="Переключить тему">
    ◐
  </button>
</header>

<main>
$Content
</main>

<footer>
  <strong>$brand.</strong>
  <p>$slogan</p>
  <p>Цифровые инструкции в формате PDF.</p>
</footer>

</body>
</html>
"@
}

function New-Purchase {
    param($Product)

    $price = [int]$Product.price

    if ($Product.status -eq "available") {

        $url = Escape-Html $Product.paymentUrl

        return @"
<div class="purchase">
  <strong class="price">$price ₽</strong>
  <a class="button checkout"
     href="$url"
     target="_blank"
     rel="noopener noreferrer">
     Перейти к оплате →
  </a>
</div>
<p class="payment-note">
  Разовая оплата через Lava · Автоматическая выдача PDF
</p>
"@
    }

    if ($Product.status -eq "coming") {
        return '<div class="pending">Инструкция готовится к выпуску</div>'
    }

    return '<div class="pending">Инструкция запланирована</div>'
}

function New-Card {
    param(
        $Product,
        [string]$Prefix
    )

    $id = $Product.id
    $name = Escape-Html $Product.name
    $short = Escape-Html $Product.shortName
    $subtitle = Escape-Html $Product.subtitle
    $status = $Product.status
    $color = $Product.color
    $category = Escape-Html $Product.category
    $search = Escape-Html "$($Product.name) $($Product.keywords)"
    $difficulty = [int]$Product.difficulty

    $purchase = New-Purchase $Product

    return @"
<article class="card"
         data-model="$(Escape-Html $Product.model)"
         data-category="$category"
         data-status="$status"
         data-search="$search"
         style="--accent:$color">

  <a class="visual"
     href="${Prefix}products/$id/index.html">
    <span>$short</span>
  </a>

  <div class="card-content">

    <div class="meta">
      PDF · Сложность $difficulty/5
    </div>

    <h3>$name</h3>

    <p>$subtitle</p>

    <a class="details"
       href="${Prefix}products/$id/index.html">
      Подробнее →
    </a>

    $purchase

  </div>
</article>
"@
}

$homeCards = ""
$catalogCards = ""

foreach ($p in $products) {

    $catalogCards += New-Card $p "../"

    if ($p.featured) {
        $homeCards += New-Card $p ""
    }
}

$homeBody = @"
<section class="hero">

  <div class="hero-copy">
    <div class="eyebrow">CUBESTEP · VISUAL LEARNING</div>

    <h1>
      Собери.<br>
      Пойми.<br>
      <span>Повтори.</span>
    </h1>

    <p>
      Научись собирать головоломки с нуля.
      Понятные объяснения и наглядные схемы.
    </p>

    <div class="hero-actions">
      <a class="button" href="catalog/index.html">
        Открыть каталог →
      </a>

      <a class="ghost-button" href="timer/index.html">
        Таймер сборки
      </a>
    </div>
  </div>

  <div class="hero-visual">
    <div class="hero-symbol">3×3</div>
  </div>

</section>

<section class="section" id="catalog">

  <div class="eyebrow">ИНСТРУКЦИИ</div>

  <h2>Выбери головоломку.</h2>

  <div class="cards">
    $homeCards
  </div>

  <a class="details" href="catalog/index.html">
    Посмотреть весь каталог →
  </a>

</section>

<section class="section" id="tools">

  <div class="eyebrow">БЕСПЛАТНО</div>

  <h2>Инструменты, а не только магазин.</h2>

  <p class="tool-lead">
    Сайтом можно пользоваться и без покупки: замеряй время сборки,
    тренируй формулы и держи прогресс под рукой.
  </p>

  <div class="tools-grid">

    <a class="tools-card" href="timer/index.html" style="--accent:#0071e3">
      <div class="tools-icon">◷</div>
      <h3>Таймер спидкубера</h3>
      <p>
        Скрамблы для шести головоломок, инспекция, средние по WCA
        и история попыток прямо в браузере.
      </p>
      <span class="tools-link">Открыть таймер →</span>
    </a>

    <a class="tools-card" href="algorithms/index.html" style="--accent:#8953ed">
      <div class="tools-icon">R</div>
      <h3>Шпаргалка формул</h3>
      <p>
        Нотация движений и формулы всех семи этапов сборки 3×3.
        Нажми на алгоритм — и он уже в буфере обмена.
      </p>
      <span class="tools-link">Открыть шпаргалку →</span>
    </a>

    <a class="tools-card" href="catalog/index.html" style="--accent:#18b978">
      <div class="tools-icon">▤</div>
      <h3>Полные инструкции</h3>
      <p>
        Подробные PDF с картинками: каждый этап, частые ошибки
        и проверка результата.
      </p>
      <span class="tools-link">Смотреть каталог →</span>
    </a>

  </div>

</section>

<section class="section">

  <h2>Как получить инструкцию?</h2>

  <div class="steps">

    <article>
      <strong>01</strong>
      <h3>Выбери</h3>
      <p>Найди подходящую головоломку.</p>
    </article>

    <article>
      <strong>02</strong>
      <h3>Оплати</h3>
      <p>Разовая оплата через Lava.</p>
    </article>

    <article>
      <strong>03</strong>
      <h3>Скачай</h3>
      <p>Получи PDF после подтверждения оплаты.</p>
    </article>

  </div>

</section>
"@

$catalogBody = @"
<section class="section">

  <div class="eyebrow">CUBESTEP</div>

  <h1 class="page-title">Каталог.</h1>

  <p>Найди свою следующую головоломку.</p>

  <div class="filters">
    <input id="search"
           placeholder="Поиск инструкций..."
           aria-label="Поиск">

    <select id="category" aria-label="Категория">
      <option value="all">Все категории</option>
      <option value="cube">Кубики</option>
      <option value="other">Другие головоломки</option>
      <option value="bundle">Комплекты</option>
    </select>

    <select id="availability" aria-label="Доступность">
      <option value="all">Все статусы</option>
      <option value="available">В продаже</option>
      <option value="coming">Готовятся</option>
      <option value="planned">Планируются</option>
    </select>
  </div>

  <div class="cards">
    $catalogCards
  </div>

  <p id="empty" hidden>Ничего не найдено.</p>

</section>
"@

Write-Utf8 "$site\index.html" (
    New-Page "Головоломки с нуля" $homeBody ""
)

Write-Utf8 "$site\catalog\index.html" (
    New-Page "Каталог" $catalogBody "../"
)

foreach ($p in $products) {

    $id = $p.id
    $name = Escape-Html $p.name
    $short = Escape-Html $p.shortName
    $sub = Escape-Html $p.subtitle
    $description = Escape-Html $p.description
    $difficulty = [int]$p.difficulty
    $color = $p.color

    $purchase = New-Purchase $p

    $contents = ""

    foreach ($item in $p.contents) {
        $itemText = Escape-Html $item
        $contents += "<li>$itemText</li>"
    }

    $contentBlock = ""

    if ($contents) {
        $contentBlock = @"
<section class="section content-box">
  <h2>Содержание инструкции.</h2>
  <ol>$contents</ol>
</section>
"@
    }

    $previewBlock = ""

    foreach ($image in $p.preview) {

        $previewPath = Join-Path $site "assets\previews\$image"

        if (Test-Path $previewPath) {
            $previewBlock += @"
<a href="../../assets/previews/$image" target="_blank"
   rel="noopener noreferrer">
  <img loading="lazy"
       src="../../assets/previews/$image"
       alt="Предпросмотр инструкции">
</a>
"@
        }
        else {
            Write-Host "Missing preview: $image" -ForegroundColor Yellow
        }
    }

    if ($previewBlock) {
        $previewBlock = @"
<section class="section">
  <h2>Загляни внутрь.</h2>
  <div class="previews">$previewBlock</div>
</section>
"@
    }

    $stageText = ""

    if ($p.stages -gt 0) {
        $stageText = "<p>Этапов сборки: $($p.stages)</p>"
    }

    $bundleInfo = ""

    if ($p.category -eq "bundle") {

        $sum = 0

        foreach ($memberId in $p.includes) {
            $sum += [int]$allIds[$memberId].price
        }

        $saving = $sum - [int]$p.price

        if ($saving -gt 0) {
            $bundleInfo = @"
<p>Отдельно: $sum ₽</p>
<p>Цена комплекта: $($p.price) ₽</p>
<p>Разница в стоимости: $saving ₽</p>
"@
        }
    }

    $body = @"
<section class="section">

  <a class="details" href="../../catalog/index.html">
    ← Вернуться в каталог
  </a>

  <div class="product-layout" data-model="$(Escape-Html $p.model)" style="--accent:$color">

    <div class="visual large">
      <span>$short</span>
    </div>

    <div>

      <div class="eyebrow">CUBESTEP · PDF</div>

      <h1 class="product-title">$name</h1>

      <h3>$sub</h3>

      <p>$description</p>

      <p>Сложность: $difficulty из 5</p>

      $stageText

      $bundleInfo

      $purchase

      <p class="payment-note">
        Цифровой товар. Физическая головоломка не входит.
      </p>

    </div>

  </div>

</section>

$previewBlock

$contentBlock
"@

    $productPage = New-Page $p.name $body "../../"

    Write-Utf8 "$site\products\$id\index.html" $productPage

    Write-Host "Product: $id" -ForegroundColor Green
}

$publicIds = @($products | ForEach-Object { $_.id })

Get-ChildItem "$site\products" -Directory |
    Where-Object {
        $_.Name -notin $publicIds -and
        $_.Name -cmatch '^[a-z0-9]+(-[a-z0-9]+)*$'
    } |
    ForEach-Object {
        $oldPage = Join-Path $_.FullName "index.html"

        if (Test-Path $oldPage) {
            $oldPageContent = Get-Content $oldPage -Raw -Encoding UTF8

            if ($oldPageContent -match 'CUBESTEP · PDF') {
                Remove-Item -LiteralPath $oldPage
            }
        }
    }

$checkout = $products |
    Where-Object { $_.id -eq "cube-3x3" }

if ($checkout -and $checkout.status -eq "available") {

    $generatedHtml = Get-Content `
        "$site\products\cube-3x3\index.html" `
        -Raw -Encoding UTF8

    if (!$generatedHtml.Contains((Escape-Html $checkout.paymentUrl))) {
        throw "Checkout link was not generated."
    }

    Write-Host "Checkout link generated." -ForegroundColor Green
}

Write-Host ""
Write-Host "BUILD COMPLETE" -ForegroundColor Green
Write-Host "Products: $($products.Count)" -ForegroundColor Cyan
Write-Host "Website: $site" -ForegroundColor Cyan