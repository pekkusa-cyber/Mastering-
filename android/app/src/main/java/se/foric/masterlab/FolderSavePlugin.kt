package se.foric.masterlab

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * Sparar en exporterad fil direkt i en mapp som användaren valt (Androids mappväljare, Storage Access Framework).
 * Mappen väljs en gång, behörigheten sparas av Android och mappen används som standard tills man väljer en ny.
 * Ingen lagringsbehörighet behövs: användaren ger åtkomst till just den mappen.
 */
@CapacitorPlugin(name = "FolderSave")
class FolderSavePlugin : Plugin() {

    /** Öppnar Androids mappväljare. Svarar { uri, name } eller { cancelled: true }. */
    @PluginMethod
    fun pickFolder(call: PluginCall) {
        val i = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                    Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
            )
        }
        startActivityForResult(call, i, "pickResult")
    }

    @ActivityCallback
    private fun pickResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            call.resolve(JSObject().put("cancelled", true))
            return
        }
        try {
            context.contentResolver.takePersistableUriPermission(
                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            )
        } catch (_: Throwable) { /* vissa leverantörer ger ingen bestående behörighet – då frågar nästa export igen */ }
        call.resolve(JSObject().put("uri", uri.toString()).put("name", label(uri)))
    }

    /** Finns mappen kvar och får appen fortfarande skriva i den? */
    @PluginMethod
    fun check(call: PluginCall) {
        val tree = call.getString("folder")?.let { Uri.parse(it) }
        val ok = tree != null && context.contentResolver.persistedUriPermissions.any { it.uri == tree && it.isWritePermission }
        call.resolve(JSObject().put("ok", ok))
    }

    /**
     * Kopierar en redan skriven fil (source: file://- eller content://-adress) till mappen med namnet `name`.
     * Svarar med det slutliga namnet (Android lägger till (1) om namnet redan finns).
     */
    @PluginMethod
    fun copyToFolder(call: PluginCall) {
        Thread {
            try {
                val tree = Uri.parse(call.getString("folder") ?: throw Exception("mapp saknas"))
                val source = Uri.parse(call.getString("source") ?: throw Exception("källa saknas"))
                val name = call.getString("name") ?: throw Exception("namn saknas")
                val mime = call.getString("mime") ?: "application/octet-stream"
                val cr = context.contentResolver
                if (cr.persistedUriPermissions.none { it.uri == tree && it.isWritePermission })
                    throw Exception("Mappen är inte längre tillgänglig – välj den igen.")
                val parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
                val doc = DocumentsContract.createDocument(cr, parent, mime, name)
                    ?: throw Exception("Kunde inte skapa filen i mappen.")
                (cr.openInputStream(source) ?: throw Exception("Kunde inte läsa filen som ska sparas")).use { input ->
                    (cr.openOutputStream(doc, "w") ?: throw Exception("Kunde inte skriva i mappen")).use { out -> input.copyTo(out, 256 * 1024) }
                }
                val finalName = cr.query(doc, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                    if (c.moveToFirst()) c.getString(0) else null
                } ?: name
                call.resolve(JSObject().put("name", finalName))
            } catch (e: Throwable) {
                call.reject(e.message ?: e.javaClass.simpleName)
            }
        }.start()
    }

    /** Mappens namn i klartext: "primary:Music/Masters" → "Intern lagring/Music/Masters". */
    private fun label(tree: Uri): String = folderLabel(DocumentsContract.getTreeDocumentId(tree))

    companion object {
        fun folderLabel(docId: String): String {
            val vol = docId.substringBefore(':')
            val path = docId.substringAfter(':', "")
            val root = if (vol == "primary") "Intern lagring" else "SD-kort"
            return if (path.isEmpty()) root else "$root/$path"
        }
    }
}
