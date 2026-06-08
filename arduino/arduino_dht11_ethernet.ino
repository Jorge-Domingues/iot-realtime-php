// =========================================================
// arduino_dht11_ethernet.ino
// Sistema IoT - Monitoramento Ambiental
//
// Hardware:
//   - Arduino (Uno / Mega)
//   - Sensor DHT11 ou DHT22
//   - Shield Ethernet W5100
//
// Fluxo:
//   1. Conecta à rede
//   2. Busca configuração no backend (pino + intervalo)
//   3. Inicializa o sensor no pino correto
//   4. Envia leituras periodicamente
//
// Dependências (instalar pelo Library Manager):
//   - DHT sensor library (Adafruit)
//   - Adafruit Unified Sensor
//   - ArduinoJson (by Benoit Blanchon) v6+
//   - Ethernet (built-in)
// =========================================================

#include <SPI.h>
#include <Ethernet.h>
#include <DHT.h>
#include <ArduinoJson.h>

// --- Configuração de rede --------------------------------
byte mac[]     = { 0xDE, 0xAD, 0xBE, 0xEF, 0xFE, 0xED };
IPAddress ip(192, 168, 1, 177);        // IP fixo do Arduino
IPAddress gateway(192, 168, 1, 1);
IPAddress subnet(255, 255, 255, 0);

// --- Chave de identificação do sensor ----------------------
// Cole aqui a chave gerada no painel web ao cadastrar o sensor.
// Exemplo: const char* CHAVE_SENSOR = "a3f9b1c2d4e6";
const char* CHAVE_SENSOR = "COLE_SUA_CHAVE_AQUI";

// --- IP do servidor backend (Laragon) --------------------
IPAddress servidorIP(192, 168, 1, 100);
const int PORTA_SERVIDOR = 80;

// --- Configuração dinâmica (preenchida pelo backend) -----
int  pinoDados      = 2;    // Pino do sensor (padrão D2)
unsigned long intervaloMs = 10000UL; // Intervalo em ms (padrão 10s)
bool configurado    = false;

// --- Objeto DHT (inicializado depois de buscar o pino) ---
DHT* dht = nullptr;

// --- Cliente Ethernet ------------------------------------
EthernetClient cliente;

// --- Controle de tempo -----------------------------------
unsigned long ultimoEnvio = 0;

// =========================================================
void setup() {
    Serial.begin(9600);
    Serial.println(F("=== IoT Monitor - Iniciando ==="));

    // Inicia Ethernet com IP fixo
    Ethernet.begin(mac, ip, gateway, gateway, subnet);
    delay(1500);

    Serial.print(F("IP do Arduino: "));
    Serial.println(Ethernet.localIP());

    Serial.print(F("Chave do sensor: "));
    Serial.println(CHAVE_SENSOR);

    // Busca configuração no backend
    buscarConfiguracao();
}

// =========================================================
void loop() {
    if (!configurado) {
        // Tenta de novo a cada 10 segundos se ainda não configurou
        delay(10000);
        buscarConfiguracao();
        return;
    }

    unsigned long agora = millis();

    // --- LEITURA EM TEMPO REAL NO MONITOR SERIAL (DEBUG) -----
    // Lê e exibe no terminal a cada 2 segundos para testar a fiação
    static unsigned long ultimoDebug = 0;
    if (agora - ultimoDebug >= 2000) {
        ultimoDebug = agora;
        if (dht != nullptr) {
            float h = dht->readHumidity();
            float t = dht->readTemperature();
            Serial.print(F("[DEBUG TEMPO REAL] "));
            if (isnan(h) || isnan(t)) {
                Serial.println(F("Falha ao ler o sensor DHT! Verifique a fiacao."));
            } else {
                Serial.print(F("Temp: "));
                Serial.print(t, 1);
                Serial.print(F(" C | Umid: "));
                Serial.print(h, 1);
                Serial.println(F(" %"));
            }
        }
    }

    // --- ENVIO PERIÓDICO PARA O BANCO DE DADOS -----------------
    if (agora - ultimoEnvio >= (unsigned long) intervaloMs || ultimoEnvio == 0) {
        ultimoEnvio = agora;
        Serial.print(F("[ENVIO] Disparando leitura. Intervalo: "));
        Serial.print(intervaloMs / 1000);
        Serial.println(F("s"));
        enviarLeitura();
    }
}

// =========================================================
// Busca pino e intervalo no backend via config_arduino.php
// =========================================================
void buscarConfiguracao() {
    Serial.println(F("[CONFIG] Buscando configuracao no servidor..."));

    String path = "/Projeto%20IOT/backend/api/config_arduino.php?chave_sensor=";
    path += CHAVE_SENSOR;

    String resposta = fazerGetRequest(path);

    if (resposta.length() == 0) {
        Serial.println(F("[CONFIG] Sem resposta do servidor."));
        return;
    }

    // Exibe a resposta recebida para facilitar o debug
    Serial.print(F("[CONFIG] Resposta recebida do servidor: "));
    Serial.println(resposta);

    // Parse JSON
    StaticJsonDocument<256> doc;
    DeserializationError erro = deserializeJson(doc, resposta);

    if (erro) {
        Serial.print(F("[CONFIG] Erro ao parsear JSON: "));
        Serial.println(erro.c_str());
        return;
    }

    if (strcmp(doc["status"], "sucesso") != 0) {
        Serial.print(F("[CONFIG] Servidor retornou erro: "));
        Serial.println(doc["mensagem"] | "Erro desconhecido");
        return;
    }

    // Lê os valores do JSON
    pinoDados   = doc["dados"]["pino_dados"]      | 2;
    intervaloMs = (unsigned long)(doc["dados"]["intervalo_envio"] | 10) * 1000UL;

    // Determina o tipo do sensor
    const char* tipoStr = doc["dados"]["tipo_sensor"] | "DHT11";
    uint8_t tipoSensor  = DHT11;
    if (strcmp(tipoStr, "DHT22") == 0) tipoSensor = DHT22;

    // Inicializa o sensor com o pino correto
    if (dht != nullptr) {
        delete dht;
    }
    dht = new DHT(pinoDados, tipoSensor);
    dht->begin();

    configurado = true;

    Serial.print(F("[CONFIG] Pino:     D"));
    Serial.println(pinoDados);
    Serial.print(F("[CONFIG] Tipo:     "));
    Serial.println(tipoStr);
    Serial.print(F("[CONFIG] Intervalo: "));
    Serial.print(intervaloMs / 1000);
    Serial.println(F("s"));
    Serial.println(F("[CONFIG] Sensor pronto."));
}

// =========================================================
// Lê o sensor e envia os dados ao backend
// =========================================================
void enviarLeitura() {
    if (dht == nullptr) return;

    float umidade     = dht->readHumidity();
    float temperatura = dht->readTemperature();

    if (isnan(umidade) || isnan(temperatura)) {
        Serial.println(F("[ERRO] Falha ao ler o sensor DHT."));
        return;
    }

    Serial.print(F("[INFO] Temperatura: "));
    Serial.print(temperatura, 1);
    Serial.print(F("C  |  Umidade: "));
    Serial.print(umidade, 1);
    Serial.println(F("%"));

    String path = "/Projeto%20IOT/backend/api/receber.php?chave_sensor=";
    path += CHAVE_SENSOR;
    path += "&temperatura=";
    path += String(temperatura, 1);
    path += "&umidade=";
    path += String(umidade, 1);

    // Debug: URL completa enviada ao servidor
    Serial.print(F("[SEND] URL: "));
    Serial.println(path);

    String httpResposta = fazerGetRequest(path);

    // Debug: resposta completa do servidor
    Serial.print(F("[HTTP] Resposta: "));
    Serial.println(httpResposta);
}

// =========================================================
// Executa uma requisição GET e retorna o corpo da resposta
// =========================================================
String fazerGetRequest(const String& path) {
    String corpo = "";

    if (!cliente.connect(servidorIP, PORTA_SERVIDOR)) {
        Serial.println(F("[ERRO] Sem conexao com o servidor."));
        return corpo;
    }

    // Envia HTTP GET
    cliente.print(F("GET "));
    cliente.print(path);
    cliente.println(F(" HTTP/1.1"));
    cliente.print(F("Host: "));
    cliente.println(servidorIP);
    cliente.println(F("Connection: close"));
    cliente.println();

    // Aguarda resposta
    unsigned long timeout = millis();
    while (!cliente.available() && millis() - timeout < 5000) {
        delay(10);
    }

    // Pula os cabeçalhos HTTP, lê apenas o corpo (após linha em branco)
    bool cabecalhoLido = false;
    String linhaCabecalho = "";

    while (cliente.available()) {
        char c = cliente.read();

        if (!cabecalhoLido) {
            linhaCabecalho += c;
            if (linhaCabecalho.endsWith("\r\n\r\n")) {
                cabecalhoLido = true;
                linhaCabecalho = "";
            }
        } else {
            corpo += c;
        }
    }

    // Aguarda o encerramento completo da conexão (necessário para o W5100)
    cliente.stop();
    unsigned long tStop = millis();
    while (cliente.status() != 0 && millis() - tStop < 2000) {
        delay(10);
    }
    return corpo;
}
