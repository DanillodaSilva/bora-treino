package app.bora.treino.saude

import java.time.LocalDate

object SaudeRegras {

    const val KG_MIN = 25.0
    const val KG_MAX = 350.0

    @JvmStatic
    fun pesoValido(kg: Double): Boolean = kg in KG_MIN..KG_MAX

    @JvmStatic
    fun passosPorDia(
        desde: LocalDate,
        ate: LocalDate,
        totais: Map<LocalDate, Long>
    ): List<Pair<LocalDate, Long>> =
        generateSequence(desde) { it.plusDays(1) }
            .takeWhile { !it.isAfter(ate) }
            .map { it to (totais[it] ?: 0L) }
            .toList()
}
