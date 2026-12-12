package app.bora.treino.saude

import android.content.ActivityNotFoundException
import android.content.Intent
import androidx.activity.result.ActivityResultLauncher
import android.net.Uri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import kotlin.coroutines.Continuation
import kotlin.coroutines.EmptyCoroutineContext
import kotlin.coroutines.startCoroutine

private const val PACOTE = "com.google.android.apps.healthdata"
private const val PAGINA = 1000

@CapacitorPlugin(name = "Saude")
class SaudePlugin : Plugin() {

    private val lerPeso = HealthPermission.getReadPermission(WeightRecord::class)
    private val lerPassos = HealthPermission.getReadPermission(StepsRecord::class)

    private lateinit var pedido: ActivityResultLauncher<Set<String>>
    private var aguardando: PluginCall? = null

    override fun load() {
        pedido = bridge.registerForActivityResult(
            PermissionController.createRequestPermissionResultContract()
        ) {
            val call = aguardando
            aguardando = null
            if (call != null) responderPermissao(call)
        }
    }

    @PluginMethod
    fun disponibilidade(call: PluginCall) {
        val estado = when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> "disponivel"
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "precisa_instalar"
            else -> "indisponivel"
        }
        call.resolve(JSObject().put("estado", estado))
    }

    @PluginMethod
    fun temPermissao(call: PluginCall) = responderPermissao(call)

    @PluginMethod
    fun pedirPermissao(call: PluginCall) {
        if (aguardando != null) {
            call.reject("pedido em andamento")
            return
        }
        aguardando = call
        activity.runOnUiThread {
            try {
                pedido.launch(setOf(lerPeso, lerPassos))
            } catch (e: ActivityNotFoundException) {
                aguardando = null
                call.reject("Health Connect não encontrado", e)
            }
        }
    }

    @PluginMethod
    fun lerPesos(call: PluginCall) {
        val desde = call.getString("desde")
        val ate = call.getString("ate")
        if (desde == null || ate == null) {
            call.reject("período inválido")
            return
        }
        rodar(call) {
            val periodo = TimeRangeFilter.between(Instant.parse(desde), Instant.parse(ate))
            val pesos = JSArray()
            var pagina: String? = null
            do {
                val resposta = cliente().readRecords(
                    ReadRecordsRequest(
                        WeightRecord::class,
                        periodo,
                        pageSize = PAGINA,
                        pageToken = pagina
                    )
                )
                for (r in resposta.records) {
                    val kg = r.weight.inKilograms
                    if (!SaudeRegras.pesoValido(kg)) continue
                    pesos.put(
                        JSObject()
                            .put("id", r.metadata.id)
                            .put("quando", r.time.toString())
                            .put("kg", kg)
                    )
                }
                pagina = resposta.pageToken
            } while (pagina != null)
            JSObject().put("pesos", pesos)
        }
    }

    @PluginMethod
    fun lerPassosPorDia(call: PluginCall) {
        val de = call.getString("desde")
        val fim = call.getString("ate")
        if (de == null || fim == null) {
            call.reject("período inválido")
            return
        }
        rodar(call) {
            val desde = LocalDate.parse(de)
            val ate = LocalDate.parse(fim)
            val grupos = cliente().aggregateGroupByPeriod(
                AggregateGroupByPeriodRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(
                        desde.atStartOfDay(),
                        ate.plusDays(1).atStartOfDay()
                    ),
                    timeRangeSlicer = Period.ofDays(1)
                )
            )
            val totais = grupos.associate {
                it.startTime.toLocalDate() to (it.result[StepsRecord.COUNT_TOTAL] ?: 0L)
            }
            val passos = JSArray()
            for ((data, total) in SaudeRegras.passosPorDia(desde, ate, totais)) {
                passos.put(JSObject().put("data", data.toString()).put("total", total))
            }
            JSObject().put("passos", passos)
        }
    }

    @PluginMethod
    fun abrirInstalacao(call: PluginCall) {
        val loja = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$PACOTE"))
            .setPackage("com.android.vending")
        val site = Intent(
            Intent.ACTION_VIEW,
            Uri.parse("https://play.google.com/store/apps/details?id=$PACOTE")
        )
        abrir(call, loja, site)
    }

    @PluginMethod
    fun abrirConfiguracoes(call: PluginCall) =
        abrir(call, Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))

    private fun abrir(call: PluginCall, vararg opcoes: Intent) {
        for (intent in opcoes) {
            try {
                activity.startActivity(intent)
                call.resolve()
                return
            } catch (_: ActivityNotFoundException) {
                continue
            }
        }
        call.reject("nada para abrir")
    }

    private fun cliente() = HealthConnectClient.getOrCreate(context)

    private fun responderPermissao(call: PluginCall) = rodar(call) {
        val dadas =
            if (HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) {
                cliente().permissionController.getGrantedPermissions()
            } else {
                emptySet()
            }
        JSObject().put("peso", lerPeso in dadas).put("passos", lerPassos in dadas)
    }

    private fun rodar(call: PluginCall, bloco: suspend () -> JSObject) {
        bloco.startCoroutine(
            Continuation(EmptyCoroutineContext) { resultado ->
                resultado.fold(
                    { call.resolve(it) },
                    { call.reject(it.message ?: "erro ao ler o Health Connect", it as? Exception) }
                )
            }
        )
    }
}
