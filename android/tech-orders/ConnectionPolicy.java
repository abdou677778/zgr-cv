package com.zgr.techorders;

/** Pure policy, also executable in JVM tests without an emulator. */
public final class ConnectionPolicy {
    public static String failure(int code) {
        switch(code) {
            case -2: return "DNS : le réseau ne trouve pas le serveur ZGR. Essayez un autre Wi-Fi ou les données mobiles. Si seul ce Wi-Fi échoue, vérifiez son DNS ou son filtrage avec son gestionnaire.";
            case -6: return "Connexion au serveur impossible : réseau, routeur ou filtrage possible. Comparez Wi-Fi et données mobiles.";
            case -8: return "Le serveur ne répond pas assez vite sur ce réseau. Réessayez ; une réinstallation ne corrige pas un délai réseau.";
            case -7: return "La connexion a été interrompue. Vérifiez la stabilité du Wi-Fi ou des données mobiles puis réessayez.";
            case -11: return "La connexion HTTPS sécurisée a échoué. Vérifiez la date et l’heure du téléphone et essayez un autre réseau. La vérification du certificat reste active.";
            default: return "Le chargement n’a pas abouti (code réseau " + code + "). Lancez le diagnostic pour vérifier l’accès au serveur.";
        }
    }
    public static String http(int status) {
        if(status==403) return "Accès refusé par le serveur (HTTP 403). Un filtrage ou une vérification d’accès peut être en cause. Ne réinstallez pas l’application : lancez le diagnostic et comparez les réseaux.";
        if(status>=500) return "Serveur temporairement indisponible (HTTP " + status + "). Réessayez plus tard.";
        return "Réponse du serveur : HTTP " + status + ". Lancez le diagnostic.";
    }
    public static String advice(boolean active, boolean portal, boolean validated) {
        if(!active) return "Aucun réseau actif. Activez le Wi-Fi ou les données mobiles.";
        if(portal) return "Ce réseau demande une connexion sur un portail. Ouvrez la notification Android « Se connecter au réseau ». Ne saisissez pas vos identifiants ZGR sur ce portail.";
        if(!validated) return "Android n’a pas confirmé l’accès Internet de ce réseau. Le test HTTPS ci-dessous contrôle directement le serveur ZGR.";
        return "Android indique un accès Internet. Un DNS ou filtrage du réseau peut malgré tout bloquer un domaine précis.";
    }
    private ConnectionPolicy() {}
}
