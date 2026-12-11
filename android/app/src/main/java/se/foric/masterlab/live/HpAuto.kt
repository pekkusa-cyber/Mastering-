package se.foric.masterlab.live

import org.json.JSONObject

/**
 * Automatisk hörlurskorrigering (ren Kotlin, testas på JVM). Korrigeringen hör till en utgång: slår du på den med
 * vissa hörlurar anslutna kopplas de (nyckel = utgångens typ + namn). Byter ljudet till något annat (bilen, högtalaren,
 * en annan högtalare) stängs den av; kommer de kopplade hörlurarna tillbaka slås den på igen med deras kurva.
 * Utan koppling räcker det att utgångens namn stämmer med hörlurarnas namn (t.ex. "Soundcore Liberty 4 Pro").
 */
object HpAuto {
    private val SKIP = setOf("the", "and", "with", "headphones", "headset", "earbuds", "wireless", "true", "tws", "bt", "le")

    fun tokens(s: String): Set<String> =
        s.lowercase().split(Regex("[^\\p{L}\\p{N}]+")).filter { (it.length >= 2 || it.all(Char::isDigit)) && it.isNotEmpty() && it !in SKIP }.toSet()

    /**
     * Utgångens namn och hörlurarnas namn betyder samma hörlurar: alla ord i det kortare namnet finns i det längre
     * ("Liberty 4 Pro" = "Soundcore Liberty 4 Pro", men inte "Liberty 4 NC"; "Jabra Elite 75t" ≠ "Jabra Elite 85h").
     */
    fun nameMatches(device: String, hp: String): Boolean {
        val a = tokens(device); val b = tokens(hp)
        if (a.isEmpty() || b.isEmpty()) return false
        val (short, long) = if (a.size <= b.size) a to b else b to a
        return long.containsAll(short) && (short.size >= 2 || short == long)
    }

    data class Decision(val on: Boolean, val correction: JSONObject?, val reason: String)

    /**
     * Vad som ska gälla när utgången blir [key]/[name]. [bound] = kopplade utgångar (nyckel → korrigering med name/id),
     * [current] = senast använda korrigering (för namnmatchning när inget är kopplat).
     */
    fun decide(key: String, name: String, kind: String, bound: JSONObject, current: JSONObject?): Decision {
        bound.optJSONObject(key)?.let { return if (it.optBoolean("off", false)) Decision(false, null, "avstängd") else Decision(true, it, "kopplad") }
        if (kind != "högtalare") {
            val keys = bound.keys().asSequence().toList()
            for (k in keys) {
                val c = bound.optJSONObject(k) ?: continue
                if (c.optBoolean("off", false)) continue
                if (nameMatches(name, c.optString("name"))) return Decision(true, c, "namn")
            }
            if (current != null && nameMatches(name, current.optString("name"))) return Decision(true, current, "namn")
        }
        return Decision(false, null, if (kind == "högtalare") "högtalare" else "andra")
    }
}
