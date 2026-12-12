package app.bora.treino.saude

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SaudeRegrasTest {

    @Test
    fun aceitaSoDe25A350Kg() {
        assertFalse(SaudeRegras.pesoValido(20.0))
        assertTrue(SaudeRegras.pesoValido(25.0))
        assertTrue(SaudeRegras.pesoValido(82.4))
        assertTrue(SaudeRegras.pesoValido(350.0))
        assertFalse(SaudeRegras.pesoValido(400.0))
    }

    @Test
    fun completaComZeroOsDiasSemPassos() {
        val dias = SaudeRegras.passosPorDia(
            LocalDate.of(2026, 11, 29),
            LocalDate.of(2026, 12, 2),
            mapOf(
                LocalDate.of(2026, 11, 30) to 6240L,
                LocalDate.of(2026, 12, 2) to 100L,
                LocalDate.of(2026, 12, 3) to 999L
            )
        )
        assertEquals(
            listOf("2026-11-29" to 0L, "2026-11-30" to 6240L, "2026-12-01" to 0L, "2026-12-02" to 100L),
            dias.map { it.first.toString() to it.second }
        )
    }

    @Test
    fun umDiaSo() {
        val hoje = LocalDate.of(2026, 12, 11)
        assertEquals(listOf(hoje to 5L), SaudeRegras.passosPorDia(hoje, hoje, mapOf(hoje to 5L)))
    }
}
