import JSZip from 'jszip';

export interface AndroidSourceFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'yaml' | 'markdown' | 'shell';
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidSourceFile[] = [
  {
    path: 'app/build.gradle.kts',
    language: 'gradle',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.phonecleaner2027.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phonecleaner2027.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        create("release") {
            val keystorePath = System.getenv("KEYSTORE_FILE")
            if (!keystorePath.isNullOrBlank()) {
                storeFile = file(keystorePath)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS")
                keyPassword = System.getenv("KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            val hasKeystore = !System.getenv("KEYSTORE_FILE").isNullOrBlank()
            if (hasKeystore) {
                signingConfig = signingConfigs.getByName("release")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.7")
    implementation("androidx.documentfile:documentfile:1.0.1")

    // Kotlin Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    // Room Database
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
}`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Scoped media permissions (Android 13+) -->
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
    <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />

    <!-- Legacy read permission capped at Android 12L (API 32) -->
    <uses-permission
        android:name="android.permission.READ_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />

    <!-- User-confirmed uninstall intent only (never silent uninstall) -->
    <uses-permission android:name="android.permission.REQUEST_DELETE_PACKAGES" />

    <application
        android:allowBackup="false"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.PhoneCleaner2027">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/data/local/CleaningHistoryEntity.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cleaning_history")
data class CleaningHistoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val timestampMillis: Long,
    val scanType: String,
    val totalFilesScanned: Int,
    val junkFilesIdentified: Int,
    val recoverableBytes: Long,
    val recoveredBytes: Long,
    val filesDeleted: Int,
    val durationMillis: Long
)`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/data/local/CleaningHistoryDao.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface CleaningHistoryDao {
    @Query("SELECT * FROM cleaning_history ORDER BY timestampMillis DESC")
    fun observeAll(): Flow<List<CleaningHistoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(record: CleaningHistoryEntity): Long

    @Query("DELETE FROM cleaning_history")
    suspend fun clearAll()
}`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/data/local/AppDatabase.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(entities = [CleaningHistoryEntity::class], version = 1, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun cleaningHistoryDao(): CleaningHistoryDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "phone_cleaner_2027.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/data/repository/StorageScannerRepository.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app.data.repository

import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.provider.MediaStore
import androidx.documentfile.provider.DocumentFile
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.security.MessageDigest

data class ScannedMediaItem(
    val uri: Uri,
    val name: String,
    val sizeBytes: Long,
    val dateModifiedMillis: Long,
    val mimeType: String,
    val sha256: String? = null
)

class StorageScannerRepository(private val context: Context) {

    suspend fun scanSafDirectory(treeUri: Uri): List<ScannedMediaItem> = withContext(Dispatchers.IO) {
        val root = DocumentFile.fromTreeUri(context, treeUri) ?: return@withContext emptyList()
        val results = mutableListOf<ScannedMediaItem>()
        traverseSaf(root, results)
        results
    }

    private fun traverseSaf(dir: DocumentFile, out: MutableList<ScannedMediaItem>) {
        for (doc in dir.listFiles()) {
            if (doc.isDirectory) {
                traverseSaf(doc, out)
            } else if (doc.isFile) {
                val name = doc.name ?: continue
                out.add(
                    ScannedMediaItem(
                        uri = doc.uri,
                        name = name,
                        sizeBytes = doc.length(),
                        dateModifiedMillis = doc.lastModified(),
                        mimeType = doc.type ?: "application/octet-stream"
                    )
                )
            }
        }
    }

    suspend fun findDuplicatePhotosViaMediaStore(): Map<String, List<ScannedMediaItem>> =
        withContext(Dispatchers.IO) {
            val projection = arrayOf(
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DISPLAY_NAME,
                MediaStore.Images.Media.SIZE,
                MediaStore.Images.Media.DATE_MODIFIED,
                MediaStore.Images.Media.MIME_TYPE
            )
            val buckets = HashMap<Long, MutableList<ScannedMediaItem>>()

            context.contentResolver.query(
                MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                projection,
                null,
                null,
                null
            )?.use { cursor ->
                val idCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media._ID)
                val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DISPLAY_NAME)
                val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.SIZE)
                val dateCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_MODIFIED)
                val mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Images.Media.MIME_TYPE)

                while (cursor.moveToNext()) {
                    val size = cursor.getLong(sizeCol)
                    if (size <= 0L) continue
                    val id = cursor.getLong(idCol)
                    val uri = ContentUris.withAppendedId(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        id
                    )
                    val item = ScannedMediaItem(
                        uri = uri,
                        name = cursor.getString(nameCol) ?: "image",
                        sizeBytes = size,
                        dateModifiedMillis = cursor.getLong(dateCol) * 1000L,
                        mimeType = cursor.getString(mimeCol) ?: "image/*"
                    )
                    buckets.getOrPut(size) { mutableListOf() }.add(item)
                }
            }

            // Compute SHA-256 only for size collisions to save CPU on budget Android devices
            val duplicates = LinkedHashMap<String, MutableList<ScannedMediaItem>>()
            for ((_, sameSizeItems) in buckets) {
                if (sameSizeItems.size < 2) continue
                for (item in sameSizeItems) {
                    val hash = sha256OfUri(item.uri) ?: continue
                    duplicates.getOrPut(hash) { mutableListOf() }.add(item.copy(sha256 = hash))
                }
            }
            duplicates.filterValues { it.size > 1 }
        }

    private fun sha256OfUri(uri: Uri): String? {
        return try {
            val digest = MessageDigest.getInstance("SHA-256")
            context.contentResolver.openInputStream(uri)?.use { stream ->
                val buffer = ByteArray(8192)
                var read: Int
                while (stream.read(buffer).also { read = it } != -1) {
                    digest.update(buffer, 0, read)
                }
            }
            digest.digest().joinToString("") { "%02x".format(it) }
        } catch (_: Exception) {
            null
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/data/repository/DeviceInfoRepository.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app.data.repository

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import androidx.core.net.toUri

data class NativeDeviceSnapshot(
    val totalStorageBytes: Long,
    val availableStorageBytes: Long,
    val totalRamBytes: Long,
    val availableRamBytes: Long,
    val batteryPercent: Int,
    val isCharging: Boolean,
    val batteryTempCelsius: Float?,
    val deviceModel: String,
    val androidVersion: String
)

class DeviceInfoRepository(private val context: Context) {

    fun captureSnapshot(): NativeDeviceSnapshot {
        val stat = StatFs(Environment.getDataDirectory().path)
        val totalStorage = stat.totalBytes
        val availableStorage = stat.availableBytes

        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        am.getMemoryInfo(memInfo)

        val batteryIntent = context.registerReceiver(
            null,
            IntentFilter(Intent.ACTION_BATTERY_CHANGED)
        )
        val level = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        val percent = if (level >= 0 && scale > 0) (level * 100) / scale else 0
        val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING ||
            status == BatteryManager.BATTERY_STATUS_FULL
        val rawTemp = batteryIntent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Int.MIN_VALUE)
        val tempC = if (rawTemp != null && rawTemp != Int.MIN_VALUE) rawTemp / 10f else null

        return NativeDeviceSnapshot(
            totalStorageBytes = totalStorage,
            availableStorageBytes = availableStorage,
            totalRamBytes = memInfo.totalMem,
            availableRamBytes = memInfo.availMem,
            batteryPercent = percent,
            isCharging = charging,
            batteryTempCelsius = tempC,
            deviceModel = "\${Build.MANUFACTURER} \${Build.MODEL}",
            androidVersion = "Android \${Build.VERSION.RELEASE} (API \${Build.VERSION.SDK_INT})"
        )
    }

    fun openAppDetailsIntent(packageName: String) {
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
            data = "package:\$packageName".toUri()
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }

    fun requestUninstallIntent(packageName: String) {
        val intent = Intent(Intent.ACTION_DELETE).apply {
            data = "package:\$packageName".toUri()
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }
}`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/ui/theme/Theme.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val CleanerDarkColorScheme = darkColorScheme(
    primary = Color(0xFF06B6D4),
    secondary = Color(0xFF2563EB),
    tertiary = Color(0xFF7C3AED),
    background = Color(0xFF060B17),
    surface = Color(0xFF0D1528),
    surfaceVariant = Color(0xFF131E36),
    onBackground = Color(0xFFF1F5F9),
    onSurface = Color(0xFFF1F5F9)
)

@Composable
fun PhoneCleaner2027Theme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CleanerDarkColorScheme,
        content = content
    )
}`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    language: 'xml',
    content: `<resources>
    <string name="app_name">PHONE CLEANER 2027</string>
    <string name="clean_now">CLEAN NOW</string>
    <string name="storage_analysis">Storage Analysis</string>
    <string name="duplicate_photos">Duplicate Photos</string>
    <string name="battery_monitor">Battery Monitor</string>
    <string name="ram_device">RAM &amp; Device</string>
    <string name="app_manager">App Manager</string>
</resources>`,
  },
  {
    path: 'app/src/main/res/values-hi/strings.xml',
    language: 'xml',
    content: `<resources>
    <string name="app_name">फोन क्लीनर 2027</string>
    <string name="clean_now">अभी क्लीन करें</string>
    <string name="storage_analysis">स्टोरेज विश्लेषण</string>
    <string name="duplicate_photos">डुप्लीकेट फ़ोटो</string>
    <string name="battery_monitor">बैटरी मॉनिटर</string>
    <string name="ram_device">RAM और डिवाइस</string>
    <string name="app_manager">ऐप मैनेजर</string>
</resources>`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    language: 'xml',
    content: `<resources>
    <style name="Theme.PhoneCleaner2027" parent="android:Theme.Material.NoActionBar">
        <item name="android:statusBarColor">#060B17</item>
        <item name="android:navigationBarColor">#060B17</item>
    </style>
</resources>`,
  },
  {
    path: 'app/src/main/java/com/phonecleaner2027/app/MainActivity.kt',
    language: 'kotlin',
    content: `package com.phonecleaner2027.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.phonecleaner2027.app.data.repository.DeviceInfoRepository
import com.phonecleaner2027.app.ui.theme.PhoneCleaner2027Theme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            PhoneCleaner2027Theme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    PhoneCleanerHomeScreen()
                }
            }
        }
    }
}

@Composable
fun PhoneCleanerHomeScreen() {
    val context = LocalContext.current
    val repo = remember { DeviceInfoRepository(context) }
    var snapshot by remember { mutableStateOf(repo.captureSnapshot()) }

    val usedStorageBytes = (snapshot.totalStorageBytes - snapshot.availableStorageBytes).coerceAtLeast(0L)
    val usedGb = usedStorageBytes / (1024f * 1024f * 1024f)
    val totalGb = snapshot.totalStorageBytes / (1024f * 1024f * 1024f)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .statusBarsPadding()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = stringResource(id = R.string.app_name),
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF06B6D4)
        )
        Text(
            text = "\${snapshot.deviceModel} · \${snapshot.androidVersion}",
            style = MaterialTheme.typography.bodySmall,
            color = Color(0xFF94A3B8)
        )

        Card(
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF0D1528)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Text(
                    text = stringResource(id = R.string.storage_analysis),
                    style = MaterialTheme.typography.titleMedium,
                    color = Color.White
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = String.format("%.1f GB / %.1f GB", usedGb, totalGb),
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            MetricTile(
                title = "Battery",
                value = "\${snapshot.batteryPercent}%",
                subtitle = snapshot.batteryTempCelsius?.let { String.format("%.1f °C", it) } ?: "—",
                modifier = Modifier.weight(1f)
            )
            MetricTile(
                title = "RAM",
                value = String.format("%.1f GB", snapshot.totalRamBytes / (1024f * 1024f * 1024f)),
                subtitle = String.format("%.1f GB free", snapshot.availableRamBytes / (1024f * 1024f * 1024f)),
                modifier = Modifier.weight(1f)
            )
        }

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f),
            contentAlignment = Alignment.Center
        ) {
            Button(
                onClick = { snapshot = repo.captureSnapshot() },
                shape = CircleShape,
                contentPadding = PaddingValues(0.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
                modifier = Modifier
                    .size(148.dp)
                    .clip(CircleShape)
                    .background(
                        Brush.linearGradient(
                            listOf(Color(0xFF2563EB), Color(0xFF06B6D4), Color(0xFF7C3AED))
                        )
                    )
            ) {
                Text(
                    text = stringResource(id = R.string.clean_now),
                    fontWeight = FontWeight.ExtraBold,
                    color = Color.White
                )
            }
        }
    }
}

@Composable
private fun MetricTile(title: String, value: String, subtitle: String, modifier: Modifier = Modifier) {
    Card(
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF0D1528)),
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(text = title, style = MaterialTheme.typography.labelMedium, color = Color(0xFF94A3B8))
            Spacer(modifier = Modifier.height(6.dp))
            Text(text = value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, color = Color.White)
            Text(text = subtitle, style = MaterialTheme.typography.bodySmall, color = Color(0xFF06B6D4))
        }
    }
}`,
  },
  {
    path: 'build.gradle.kts',
    language: 'gradle',
    content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.1.0" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.1.0" apply false
    id("com.google.devtools.ksp") version "2.1.0-1.0.29" apply false
}`,
  },
  {
    path: 'settings.gradle.kts',
    language: 'gradle',
    content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "PhoneCleaner2027"
include(":app")`,
  },
  {
    path: 'gradle.properties',
    language: 'gradle',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true`,
  },
  {
    path: 'app/proguard-rules.pro',
    language: 'gradle',
    content: `-keep class com.phonecleaner2027.app.data.local.** { *; }`,
  },
  {
    path: '.github/workflows/build-apk.yml',
    language: 'yaml',
    content: `name: Build and Release Android APK

on:
  push:
    branches: [ "main" ]
    tags: [ "v*" ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v3

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10.2'

      - name: Build Installable APK
        run: gradle :app:assembleDebug

      - name: Package Direct APK Filename
        run: cp app/build/outputs/apk/debug/app-debug.apk PHONE-CLEANER-2027.apk

      - name: Build Signed Play Store AAB (when keystore secret is configured)
        if: \${{ secrets.ANDROID_KEYSTORE_BASE64 != '' }}
        env:
          KEYSTORE_FILE: \${{ github.workspace }}/upload-keystore.jks
          KEYSTORE_PASSWORD: \${{ secrets.KEYSTORE_PASSWORD }}
          KEY_ALIAS: \${{ secrets.KEY_ALIAS }}
          KEY_PASSWORD: \${{ secrets.KEY_PASSWORD }}
        run: |
          echo "\${{ secrets.ANDROID_KEYSTORE_BASE64 }}" | base64 -d > "$KEYSTORE_FILE"
          gradle :app:bundleRelease
          cp app/build/outputs/bundle/release/app-release.aab PHONE-CLEANER-2027-playstore.aab

      - name: Upload APK Workflow Artifact
        uses: actions/upload-artifact@v4
        with:
          name: PHONE-CLEANER-2027-apk
          path: |
            PHONE-CLEANER-2027.apk
            PHONE-CLEANER-2027-playstore.aab
          if-no-files-found: ignore

      - name: Publish GitHub Release with Direct APK & Play Store AAB
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ startsWith(github.ref, 'refs/tags/') && github.ref_name || 'latest' }}
          name: PHONE CLEANER 2027 (\${{ startsWith(github.ref, 'refs/tags/') && github.ref_name || 'Latest Build' }})
          body: Direct installable Android APK (and signed Play Store AAB when keystore secrets are configured) for PHONE CLEANER 2027.
          files: |
            PHONE-CLEANER-2027.apk
            PHONE-CLEANER-2027-playstore.aab
          fail_on_unmatched_files: false
          prerelease: \${{ !startsWith(github.ref, 'refs/tags/') }}`,
  },
  {
    path: 'push-to-github.sh',
    language: 'shell',
    content: `#!/usr/bin/env bash
set -euo pipefail

REPO_URL="\${1:-https://github.com/parveenseematadussa-lab/Parveenseema.git}"
TAG_NAME="\${2:-v1.0.0}"

git init
git branch -M main
git add -A
git commit -m "Release PHONE CLEANER 2027"
git remote remove origin 2>/dev/null || true
git remote add origin "$REPO_URL"
git pull origin main --allow-unrelated-histories -X ours --no-edit || true
git push -u origin main
git tag -f "$TAG_NAME"
git push -f origin "$TAG_NAME"

echo "Done! GitHub Actions is building PHONE-CLEANER-2027.apk for your Release."`,
  },
  {
    path: 'PLAY_STORE_CHECKLIST.md',
    language: 'markdown',
    content: `# Google Play Console Release Checklist — PHONE CLEANER 2027

1. **App Bundle (.aab)**: Google Play requires a signed Android App Bundle (\`:app:bundleRelease\`).
   - In Android Studio: **Build > Generate Signed Bundle / APK > Android App Bundle**.
   - In GitHub Actions: Add \`ANDROID_KEYSTORE_BASE64\`, \`KEYSTORE_PASSWORD\`, \`KEY_ALIAS\`, and \`KEY_PASSWORD\` repository secrets so releases include \`PHONE-CLEANER-2027-playstore.aab\`.
2. **Target API 35**: \`compileSdk = 35\` and \`targetSdk = 35\` meet current Google Play target level policies.
3. **Scoped Storage Compliance**: Uses \`MediaStore\` + \`Storage Access Framework (SAF)\` and \`READ_MEDIA_*\` instead of \`MANAGE_EXTERNAL_STORAGE\`, avoiding All Files Access policy rejection.
4. **Data Safety Form**:
   - Data collected: **No**
   - Data shared with third parties: **No**
   - All scanning, SHA-256 hashing, and Room history logging stay 100% local on the device.
5. **Privacy Policy**: Host \`PRIVACY_POLICY.md\` on a public HTTPS URL (e.g., GitHub Pages) and paste that link in Play Console > App Content > Privacy Policy.`,
  },
  {
    path: 'PRIVACY_POLICY.md',
    language: 'markdown',
    content: `# Privacy Policy — PHONE CLEANER 2027

**Effective Date:** 2027

PHONE CLEANER 2027 is designed with strict local-only privacy:

- **No Data Collection or Upload:** We do not collect, transmit, sell, or upload your photos, videos, documents, installed app lists, or device diagnostics to any external server.
- **Scoped Permissions:** Media and folder access relies on Android Scoped Storage (\`MediaStore\`) and the Android Storage Access Framework (\`SAF\`), strictly limited to directories and media you authorize.
- **Explicit Deletion Consent:** Files and applications are never removed silently without your explicit confirmation.
- **Local History Only:** Scan summaries and recovered storage logs are stored locally on your device using Android Room Database.`,
  },
];

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('phone-cleaner-2027-android');
  if (!root) return;

  for (const file of ANDROID_PROJECT_FILES) {
    root.file(file.path, file.content);
  }

  root.file(
    'README.md',
    `# PHONE CLEANER 2027 — Native Android & Google Play Project\n\n## 1. Direct APK & Play Store AAB via GitHub Release\n- Repository: https://github.com/parveenseematadussa-lab/Parveenseema\n- Releases: https://github.com/parveenseematadussa-lab/Parveenseema/releases\n- Unzip and run \`bash push-to-github.sh\`.\n- GitHub Actions automatically compiles \`PHONE-CLEANER-2027.apk\` and publishes it to your GitHub Releases.\n- Add \`ANDROID_KEYSTORE_BASE64\`, \`KEYSTORE_PASSWORD\`, \`KEY_ALIAS\`, and \`KEY_PASSWORD\` secrets to also attach \`PHONE-CLEANER-2027-playstore.aab\`.\n\n## 2. Android Studio\n- Open this folder in Android Studio (JDK 17, compileSdk 35).\n- For APK: **Build > Build APK(s)**.\n- For Google Play: **Build > Generate Signed Bundle / APK > Android App Bundle**.\n`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'phone-cleaner-2027-android.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
