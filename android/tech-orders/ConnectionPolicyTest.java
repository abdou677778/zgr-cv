package com.zgr.techorders;
public final class ConnectionPolicyTest {
  private static void has(String value,String expected){if(!value.contains(expected))throw new AssertionError(value);}
  public static void main(String[] args){
    has(ConnectionPolicy.failure(-2),"DNS");
    has(ConnectionPolicy.failure(-8),"réinstallation ne corrige pas");
    has(ConnectionPolicy.failure(-11),"certificat reste active");
    has(ConnectionPolicy.http(403),"Accès refusé");
    has(ConnectionPolicy.http(503),"temporairement");
    has(ConnectionPolicy.advice(false,false,false),"Aucun réseau");
    has(ConnectionPolicy.advice(true,true,false),"portail");
    has(ConnectionPolicy.advice(true,false,false),"n’a pas confirmé");
    has(ConnectionPolicy.advice(true,false,true),"malgré tout");
    System.out.println("9 cas de diagnostic réseau valides.");
  }
}
