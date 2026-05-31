using UnityEngine;
using System.Collections.Generic;

public abstract class DeviceBase : MonoBehaviour
{
    public string deviceId;
    public string deviceName;
    public string room;
    protected string currentStatus = "off";
    
    private readonly HashSet<string> processedMessages = new HashSet<string>();
    private const int MAX_PROCESSED_MESSAGES = 100;
    private bool isSubscribed = false;

    protected virtual void Awake()
    {
        SubscribeToMQTT();
    }

    protected virtual void Start()
    {
        if (MQTTManager.Instance != null)
        {
            MQTTManager.Instance.OnConnected += OnMQTTConnected;
            MQTTManager.Instance.OnDisconnected += OnMQTTDisconnected;
        }
    }

    private void SubscribeToMQTT()
    {
        if (isSubscribed) return;
        
        if (MQTTManager.Instance != null)
        {
            MQTTManager.Instance.OnMessageReceived += OnMQTTMessage;
            isSubscribed = true;
            Debug.Log($"[{deviceName}] Subscribed to MQTT messages");
        }
    }

    private void UnsubscribeFromMQTT()
    {
        if (!isSubscribed) return;
        
        if (MQTTManager.Instance != null)
        {
            MQTTManager.Instance.OnMessageReceived -= OnMQTTMessage;
            isSubscribed = false;
            Debug.Log($"[{deviceName}] Unsubscribed from MQTT messages");
        }
    }

    private void OnMQTTConnected()
    {
        Debug.Log($"[{deviceName}] MQTT connected, requesting state sync");
        RequestStateSync();
    }

    private void OnMQTTDisconnected()
    {
        Debug.LogWarning($"[{deviceName}] MQTT disconnected");
    }

    protected virtual void OnMQTTMessage(string topic, string payload)
    {
        if (string.IsNullOrEmpty(topic) || string.IsNullOrEmpty(payload)) return;
        
        if (!topic.Contains(deviceId)) return;

        string messageKey = $"{topic}_{payload}_{Time.time:F0}";
        lock (processedMessages)
        {
            if (processedMessages.Contains(messageKey))
            {
                Debug.Log($"[{deviceName}] Duplicate message ignored: {payload}");
                return;
            }
            
            processedMessages.Add(messageKey);
            if (processedMessages.Count > MAX_PROCESSED_MESSAGES)
            {
                processedMessages.Clear();
            }
        }

        Debug.Log($"[{deviceName}] Processing command: {payload}");
        ProcessCommand(payload);
    }

    protected abstract void ProcessCommand(string payload);

    public virtual void ToggleDevice()
    {
        currentStatus = currentStatus == "on" ? "off" : "on";
        UpdateVisuals();
        PublishStatus();
    }

    protected abstract void UpdateVisuals();

    protected virtual void PublishStatus()
    {
        if (MQTTManager.Instance != null)
        {
            string statusJson = $"{{\"status\":\"{currentStatus}\"}}";
            MQTTManager.Instance.Publish(deviceId, statusJson, qos: 1, retain: true);
        }
        else
        {
            Debug.LogWarning($"[{deviceName}] MQTTManager not available, status not published");
        }
    }

    protected virtual void RequestStateSync()
    {
        if (MQTTManager.Instance != null && MQTTManager.Instance.IsConnected)
        {
            Debug.Log($"[{deviceName}] Requesting state sync");
            string syncRequest = $"{{\"syncRequest\":true,\"deviceId\":\"{deviceId}\"}}";
            MQTTManager.Instance.Publish(deviceId, syncRequest, qos: 1, retain: false);
        }
    }

    protected virtual void OnEnable()
    {
        SubscribeToMQTT();
    }

    protected virtual void OnDisable()
    {
        UnsubscribeFromMQTT();
    }

    protected virtual void OnDestroy()
    {
        UnsubscribeFromMQTT();
        
        if (MQTTManager.Instance != null)
        {
            MQTTManager.Instance.OnConnected -= OnMQTTConnected;
            MQTTManager.Instance.OnDisconnected -= OnMQTTDisconnected;
        }
        
        lock (processedMessages)
        {
            processedMessages.Clear();
        }
    }
}
