package se.foric.masterlab.live

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class HpAutoTest {
    private fun corr(name: String, id: String = "x") = JSONObject().put("name", name).put("id", id).put("gains", org.json.JSONArray(List(31) { 1.0 })).put("preamp", -3.0)

    @Test fun namnMatchning() {
        assertTrue(HpAuto.nameMatches("Liberty 4 Pro", "Soundcore Liberty 4 Pro"))
        assertTrue(HpAuto.nameMatches("Soundcore Liberty 4 Pro", "Soundcore Liberty 4 Pro"))
        assertTrue(HpAuto.nameMatches("Jabra Elite Active 75t", "Jabra Elite Active 75t"))
        assertFalse(HpAuto.nameMatches("Liberty 4 NC", "Soundcore Liberty 4 Pro"))
        assertFalse(HpAuto.nameMatches("Jabra Elite 85h", "Jabra Elite Active 75t"))
        assertFalse(HpAuto.nameMatches("VW Bluetooth", "Soundcore Liberty 4 Pro"))
        assertFalse(HpAuto.nameMatches("Telefonens högtalare", "Soundcore Liberty 4 Pro"))
        assertFalse(HpAuto.nameMatches("", "Soundcore Liberty 4 Pro"))
    }

    @Test fun koppladeHorlurarSlarPa() {
        val bound = JSONObject().put("8:Mina lurar", corr("Sony WH-1000XM5", "hp-1"))
        val d = HpAuto.decide("8:Mina lurar", "Mina lurar", "bluetooth", bound, null)
        assertTrue(d.on); assertEquals("hp-1", d.correction!!.optString("id")); assertEquals("kopplad", d.reason)
    }

    @Test fun bilenOchHogtalarenStangerAv() {
        val bound = JSONObject().put("8:Soundcore Liberty 4 Pro", corr("Soundcore Liberty 4 Pro"))
        val cur = corr("Soundcore Liberty 4 Pro")
        assertFalse(HpAuto.decide("8:VW Bluetooth", "VW Bluetooth", "bluetooth", bound, cur).on)
        assertFalse(HpAuto.decide("speaker", "Telefonens högtalare", "högtalare", bound, cur).on)
    }

    @Test fun utanKopplingRackerNamnet() {
        val d = HpAuto.decide("8:Liberty 4 Pro", "Liberty 4 Pro", "bluetooth", JSONObject(), corr("Soundcore Liberty 4 Pro"))
        assertTrue(d.on); assertEquals("namn", d.reason)
    }

    @Test fun avstangdMedLurarnaPaForblirAv() {
        val bound = JSONObject().put("8:Liberty 4 Pro", JSONObject().put("off", true))
        assertFalse(HpAuto.decide("8:Liberty 4 Pro", "Liberty 4 Pro", "bluetooth", bound, corr("Soundcore Liberty 4 Pro")).on)
    }

    @Test fun andraKoppladeLurarHittasPaNamn() {
        val bound = JSONObject().put("8:Jabra Elite Active 75t", corr("Jabra Elite Active 75t", "jabra"))
        val d = HpAuto.decide("26:Jabra Elite Active 75t", "Jabra Elite Active 75t", "bluetooth", bound, corr("Soundcore Liberty 4 Pro"))
        assertTrue(d.on); assertEquals("jabra", d.correction!!.optString("id"))
    }
}
