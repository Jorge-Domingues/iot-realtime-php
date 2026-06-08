# IoT Monitoramento Ambiental

Um sistema completo de Internet das Coisas (IoT) para monitoramento em tempo real de temperatura e umidade. Este projeto utiliza um Arduino para a coleta de dados de ambiente e uma interface web minimalista para visualização instantânea e gerenciamento.

## 📋 Escopo Geral do Sistema

O sistema é construído sobre três pilares fundamentais:

1. **Dispositivo IoT (Arduino):** Equipado com um sensor DHT11/DHT22 e um Shield Ethernet. Ele se conecta à rede local, busca suas configurações no servidor, lê os dados físicos do ambiente e transmite via HTTP.
2. **Backend (PHP + MariaDB):** Uma API escrita em PHP puro que recebe as medições do Arduino, valida a autenticidade através de uma Chave de Sensor, e armazena no banco de dados. 
3. **Frontend (Dashboard Web):** Uma interface em HTML/CSS/JS (com Bootstrap) que consome os dados do backend quase instantaneamente (atualizações a cada 500ms) usando um sistema de cache inteligente, permitindo acompanhar as mudanças em tempo real sem sobrecarregar o banco de dados.

---

## 🛠️ Requisitos

* **Software:**
  * [Laragon](https://laragon.org/) (recomendado) ou XAMPP rodando Apache, PHP e MariaDB/MySQL.
  * [Arduino IDE](https://www.arduino.cc/en/software) instalado para gravar o código na placa.
* **Hardware:**
  * Arduino Uno ou Mega.
  * Ethernet Shield W5100.
  * Sensor de Temperatura e Umidade (DHT11 ou DHT22).
  * Cabos Jumpers e Cabo de Rede (RJ45).

---

## 🚀 Passo a Passo de Instalação e Uso

### 1. Configurando o Banco de Dados e Servidor (Backend)

1. Mova a pasta deste projeto para dentro do diretório raiz do seu servidor local (no Laragon, geralmente é `C:\laragon\www`).
2. Abra seu gerenciador de banco de dados (ex: phpMyAdmin ou HeidiSQL embutido no Laragon).
3. Crie um banco de dados (por exemplo, `projeto_iot`).
4. Importe o arquivo SQL localizado na pasta `database/` para criar as tabelas necessárias (`usuarios`, `sensores`, `leituras`, `configuracoes_sensores`).
5. Na raiz da pasta `backend`, crie ou renomeie o arquivo `.env` (use o `.env.example` como base, se houver) e preencha as credenciais do seu banco de dados.

### 2. Cadastrando o Sensor no Sistema

Antes de ligar o Arduino, o sistema precisa "conhecer" o seu sensor:

1. Acesse o sistema pelo navegador (ex: `http://localhost/Projeto IOT/frontend/`).
2. Faça o login com o seu usuário administrador.
3. Vá até a tela de **Sensores** e adicione um novo sensor.
4. Defina o nome e o ambiente. O sistema irá gerar uma **Chave Única do Sensor**.
5. *Copie essa chave gerada*, você precisará colocá-la no código do Arduino!

### 3. Configurando e Gravando o Arduino (Hardware)

1. Conecte o Ethernet Shield ao Arduino.
2. Ligue o pino de dados do sensor DHT no Pino Digital 2 (por padrão). Não esqueça do VCC (5V) e GND.
3. Conecte o cabo de rede ao Shield e ao seu roteador.
4. Abra o arquivo `arduino/arduino_dht11_ethernet.ino` na sua Arduino IDE.
5. Verifique e altere as seguintes variáveis no início do código:
   - `ip`: Se quiser mudar o IP fixo da placa.
   - `CHAVE_SENSOR`: **Cole aqui a chave que você gerou no Passo 2!**
   - `servidorIP`: Coloque o IP do computador onde o Laragon (servidor PHP) está rodando.
6. Instale as bibliotecas necessárias pela Arduino IDE (Sketch > Include Library > Manage Libraries):
   - `DHT sensor library` (da Adafruit)
   - `ArduinoJson` (versão 6+)
7. Conecte o Arduino no computador via USB e clique em **Carregar (Upload)**.

### 4. Monitorando em Tempo Real

1. Com o Arduino ligado na energia e na rede, abra a aba **Monitor Serial** na Arduino IDE para ver os logs de depuração. Ele deverá mostrar a mensagem de conexão e o envio dos dados.
2. Volte ao navegador e acesse a tela do **Dashboard** no frontend do sistema.
3. Se a comunicação estiver correta, você verá a Temperatura e a Umidade se atualizando em tempo real na sua tela, além do status do sensor mudar para "Online".

---

## 📁 Estrutura de Pastas Resumida

* `arduino/` - Contém o código C++ (.ino) a ser embarcado na placa.
* `backend/` - Lógica em PHP para a API (recebimento e configuração) e conexão com banco (`.env`).
* `frontend/` - Interface visual (HTML, CSS, JS) e painel Dashboard.
* `database/` - Scripts SQL para construção e versionamento do banco de dados.

---

*Para entender em detalhes a arquitetura e futuras implementações planejadas, consulte o arquivo `briefing-sistema-iot.md` na raiz do projeto.*
