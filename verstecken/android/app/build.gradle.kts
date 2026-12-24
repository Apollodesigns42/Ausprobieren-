import java.util.Properties

plugins {
    id("com.android.application")
}

// Eigener App-Schlüssel: keystore.properties (nicht im Repository) nennt die Schlüsseldatei und die Passwörter.
// Fehlt die Datei, wird mit dem Debug-Schlüssel signiert.
val keyProps = rootProject.file("keystore.properties")
val releaseKey = keyProps.exists()

android {
    namespace = "de.versteckspiel"
    compileSdk = 34

    defaultConfig {
        applicationId = "de.versteckspiel.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 4
        versionName = "1.3"
    }

    signingConfigs {
        if (releaseKey) {
            create("release") {
                val p = Properties().apply { keyProps.inputStream().use { load(it) } }
                storeFile = rootProject.file(p.getProperty("storeFile"))
                storePassword = p.getProperty("storePassword")
                keyAlias = p.getProperty("keyAlias")
                keyPassword = p.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName(if (releaseKey) "release" else "debug")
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
