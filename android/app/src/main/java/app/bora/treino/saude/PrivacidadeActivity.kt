package app.bora.treino.saude

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import android.net.Uri
import app.bora.treino.R

class PrivacidadeActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val site = getString(R.string.url_privacidade)
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(site)))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, site, Toast.LENGTH_LONG).show()
        }
        finish()
    }
}
