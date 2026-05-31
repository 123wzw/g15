using UnityEngine;
using MQTTnet;
using MQTTnet.Client;
using MQTTnet.Client.Options;
using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;

public class MQTTManager : MonoBehaviour
{
    public static MQTTManager Instance { get; private set; }

    private IMqttClient mqttClient;
    public string brokerAddress = "localhost";
    public int port = 1883;
    public bool useWebSocket = true;
    public int webSocketPort = 3001;
    public string topicPrefix = "smarthome/device/";
    public string clientIdPrefix = "UnityClient_";

    public int reconnectDelayMs = 2000;
    public int maxReconnectAttempts = 10;
    public int messageQueueMaxSize = 1000;

    public event Action<string, string> OnMessageReceived;
    public event Action OnConnected;
    public event Action OnDisconnected;
    public event Action<string> OnConnectionError;

    private bool isConnecting = false;
    private int reconnectAttempts = 0;
    private string persistentClientId;

    private readonly Queue<PendingMessage> pendingMessages = new Queue<PendingMessage>();
    private readonly HashSet<string> subscribedTopics = new HashSet<string>();
    private readonly object lockObject = new object();

    public bool IsConnected
    {
        get { return mqttClient != null && mqttClient.IsConnected; }
    }

    public int PendingMessageCount
    {
        get { lock (lockObject) { return pendingMessages.Count; } }
    }

    private void Awake()
    {
        if (Instance == null)
        {
            Instance = this;
            DontDestroyOnLoad(gameObject);
            persistentClientId = PlayerPrefs.GetString("MQTT_ClientId", "");
            if (string.IsNullOrEmpty(persistentClientId))
            {
                persistentClientId = $"{clientIdPrefix}{Guid.NewGuid()}";
                PlayerPrefs.SetString("MQTT_ClientId", persistentClientId);
            }
        }
        else
        {
            Destroy(gameObject);
        }
    }

    private async void Start()
    {
        await ConnectAsync();
    }

    private async void OnApplicationQuit()
    {
        await CleanupConnection();
    }

    private async void OnDestroy()
    {
        await CleanupConnection();
    }

    private async Task CleanupConnection()
    {
        if (mqttClient != null)
        {
            try
            {
                if (mqttClient.IsConnected)
                {
                    await mqttClient.DisconnectAsync();
                }
                mqttClient.Dispose();
                mqttClient = null;
            }
            catch (Exception ex)
            {
                Debug.LogError($"Cleanup error: {ex.Message}");
            }
        }
    }

    private async Task ConnectAsync()
    {
        if (isConnecting)
        {
            Debug.LogWarning("Already connecting, skipping...");
            return;
        }

        isConnecting = true;

        try
        {
            if (mqttClient != null)
            {
                try
                {
                    if (mqttClient.IsConnected)
                    {
                        await mqttClient.DisconnectAsync();
                    }
                    mqttClient.Dispose();
                }
                catch { }
                mqttClient = null;
            }

            var factory = new MqttFactory();
            mqttClient = factory.CreateMqttClient();

            string serverUri;
            if (useWebSocket)
            {
                serverUri = $"ws://{brokerAddress}:{webSocketPort}/mqtt";
            }
            else
            {
                serverUri = brokerAddress;
            }

            var options = new MqttClientOptionsBuilder()
                .WithClientId(persistentClientId)
                .WithWebSocketServer(serverUri)
                .WithCleanSession(false)
                .WithKeepAlivePeriod(TimeSpan.FromSeconds(60))
                .WithCommunicationTimeout(TimeSpan.FromSeconds(30))
                .Build();

            SetupClientHandlers();

            Debug.Log($"Connecting to MQTT broker with client ID: {persistentClientId}");
            await mqttClient.ConnectAsync(options);

            reconnectAttempts = 0;
            isConnecting = false;
        }
        catch (Exception ex)
        {
            isConnecting = false;
            Debug.LogError($"MQTT Connection Error: {ex.Message}");
            OnConnectionError?.Invoke(ex.Message);
            await ScheduleReconnect();
        }
    }

    private void SetupClientHandlers()
    {
        mqttClient.UseConnectedHandler(async e =>
        {
            Debug.Log("MQTT Connected successfully");
            OnConnected?.Invoke();

            await ResubscribeTopics();
            await ProcessPendingMessages();
        });

        mqttClient.UseDisconnectedHandler(async e =>
        {
            Debug.LogWarning($"MQTT Disconnected: {e.Reason}");
            OnDisconnected?.Invoke();

            if (!e.ClientWasDisconnectedCleanly && !isConnecting)
            {
                await ScheduleReconnect();
            }
        });

        mqttClient.UseApplicationMessageReceivedHandler(e =>
        {
            try
            {
                var topic = e.ApplicationMessage.Topic;
                var payload = Encoding.UTF8.GetString(e.ApplicationMessage.Payload);
                Debug.Log($"Received MQTT message: {topic} - {payload}");
                OnMessageReceived?.Invoke(topic, payload);
            }
            catch (Exception ex)
            {
                Debug.LogError($"Error processing MQTT message: {ex.Message}");
            }
        });
    }

    private async Task ScheduleReconnect()
    {
        if (reconnectAttempts >= maxReconnectAttempts)
        {
            Debug.LogError($"Max reconnect attempts ({maxReconnectAttempts}) reached");
            OnConnectionError?.Invoke("Max reconnect attempts reached");
            return;
        }

        reconnectAttempts++;
        Debug.Log($"Scheduling reconnect attempt {reconnectAttempts}/{maxReconnectAttempts} in {reconnectDelayMs}ms");

        await Task.Delay(reconnectDelayMs);
        await ConnectAsync();
    }

    private async Task ResubscribeTopics()
    {
        if (subscribedTopics.Count == 0)
        {
            await SubscribeToTopic($"{topicPrefix}#");
            return;
        }

        foreach (var topic in subscribedTopics)
        {
            try
            {
                await mqttClient.SubscribeAsync(new MqttTopicFilterBuilder()
                    .WithTopic(topic)
                    .WithExactlyOnceQoS()
                    .Build());
                Debug.Log($"Resubscribed to topic: {topic}");
            }
            catch (Exception ex)
            {
                Debug.LogError($"Failed to resubscribe to {topic}: {ex.Message}");
            }
        }
    }

    public async Task SubscribeToTopic(string topic)
    {
        if (string.IsNullOrEmpty(topic)) return;

        lock (lockObject)
        {
            if (subscribedTopics.Contains(topic))
            {
                Debug.LogWarning($"Already subscribed to {topic}, skipping");
                return;
            }
            subscribedTopics.Add(topic);
        }

        if (IsConnected)
        {
            try
            {
                await mqttClient.SubscribeAsync(new MqttTopicFilterBuilder()
                    .WithTopic(topic)
                    .WithExactlyOnceQoS()
                    .Build());
                Debug.Log($"Subscribed to topic: {topic}");
            }
            catch (Exception ex)
            {
                Debug.LogError($"Failed to subscribe to {topic}: {ex.Message}");
            }
        }
    }

    public void Publish(string deviceId, string message, int qos = 1, bool retain = true)
    {
        var pendingMsg = new PendingMessage
        {
            DeviceId = deviceId,
            Message = message,
            QoS = qos,
            Retain = retain,
            Timestamp = DateTime.Now
        };

        lock (lockObject)
        {
            if (pendingMessages.Count >= messageQueueMaxSize)
            {
                Debug.LogWarning("Message queue full, dropping oldest message");
                pendingMessages.Dequeue();
            }
            pendingMessages.Enqueue(pendingMsg);
        }

        _ = ProcessPendingMessages();
    }

    private async Task ProcessPendingMessages()
    {
        if (!IsConnected)
        {
            Debug.LogWarning("Not connected, messages queued for later");
            return;
        }

        while (true)
        {
            PendingMessage pendingMsg = null;
            lock (lockObject)
            {
                if (pendingMessages.Count > 0)
                {
                    pendingMsg = pendingMessages.Peek();
                }
            }

            if (pendingMsg == null) break;

            try
            {
                if ((DateTime.Now - pendingMsg.Timestamp).TotalMinutes > 5)
                {
                    Debug.LogWarning($"Dropping stale message for {pendingMsg.DeviceId}");
                    lock (lockObject) { pendingMessages.Dequeue(); }
                    continue;
                }

                var topic = $"{topicPrefix}{pendingMsg.DeviceId}";
                var mqttMessage = new MqttApplicationMessageBuilder()
                    .WithTopic(topic)
                    .WithPayload(pendingMsg.Message)
                    .WithQualityOfServiceLevel(pendingMsg.QoS)
                    .WithRetainFlag(pendingMsg.Retain)
                    .Build();

                await mqttClient.PublishAsync(mqttMessage);
                Debug.Log($"Published message to {topic}: {pendingMsg.Message}");

                lock (lockObject) { pendingMessages.Dequeue(); }
            }
            catch (Exception ex)
            {
                Debug.LogError($"Failed to publish message: {ex.Message}");
                if (!IsConnected) break;
                await Task.Delay(100);
            }
        }
    }

    private class PendingMessage
    {
        public string DeviceId { get; set; }
        public string Message { get; set; }
        public int QoS { get; set; }
        public bool Retain { get; set; }
        public DateTime Timestamp { get; set; }
    }
}
