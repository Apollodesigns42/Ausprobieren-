plugins {
    id("com.android.application")
}

android {
    namespace = "de.versteckspiel"
    compileSdk = 34

    defaultConfig {
        applicationId = "de.versteckspiel.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "1.1"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Ohne eigenen Schlüssel wird mit dem Debug-Schlüssel signiert, damit die APK installierbar ist.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/game"))
}

// Das Spiel kommt aus ../versteckspiel.html; die Google-Schrift wird durch die mitgelieferte Datei ersetzt,
// damit die App ohne Internet läuft.
val prepareGame by tasks.registering(Copy::class) {
    from(rootProject.file("../versteckspiel.html"))
    into(layout.buildDirectory.dir("generated/game"))
    rename { "index.html" }
    filter { line: String ->
        when {
            line.contains("fonts.googleapis.com") && line.contains("preconnect") -> ""
            line.contains("fonts.googleapis.com/css2") ->
                "<style>@font-face{font-family:Fredoka;src:url(fredoka.woff2) format(\"woff2\");font-weight:300 700;font-display:swap}</style>"
            else -> line
        }
    }
}
tasks.named("preBuild") { dependsOn(prepareGame) }
