package se.foric.masterlab

import org.junit.Assert.assertEquals
import org.junit.Test

class FolderLabelTest {
    @Test fun internalStorageFolder() = assertEquals("Intern lagring/Music/Masters", FolderSavePlugin.folderLabel("primary:Music/Masters"))
    @Test fun internalStorageRoot() = assertEquals("Intern lagring", FolderSavePlugin.folderLabel("primary:"))
    @Test fun sdCard() = assertEquals("SD-kort/Mastring", FolderSavePlugin.folderLabel("1A2B-3C4D:Mastring"))
}
