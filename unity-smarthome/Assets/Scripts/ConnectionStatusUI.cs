using UnityEngine;
using UnityEngine.UI;

public class ConnectionStatusUI : MonoBehaviour
{
    public Text statusText;
    public Text pendingMessagesText;
    public Image statusIndicator;
    public Button reconnectButton;

    public Color connectedColor = Color.green;
    public Color disconnectedColor = Color.red;
    public Color connectingColor = Color.yellow;

    private float nextUpdateTime = 0f;
    public float updateInterval = 1f;

    private void Start()
    {
        if (reconnectButton != null)
        {
            reconnectButton.onClick.AddListener(OnReconnectClicked);
        }

        if (MQTTManager.Instance != null)
        {
            MQTTManager.Instance.OnConnected += OnConnected;
            MQTTManager.Instance.OnDisconnected += OnDisconnected;
            MQTTManager.Instance.OnConnectionError += OnConnectionError;
        }

        UpdateStatusDisplay();
    }

    private void Update()
    {
        if (Time.time >= nextUpdateTime)
        {
            nextUpdateTime = Time.time + updateInterval;
            UpdateStatusDisplay();
        }
    }

    private void UpdateStatusDisplay()
    {
        if (MQTTManager.Instance == null) return;

        bool isConnected = MQTTManager.Instance.IsConnected;
        int pendingCount = MQTTManager.Instance.PendingMessageCount;

        if (statusText != null)
        {
            statusText.text = isConnected ? "已连接" : "未连接";
        }

        if (pendingMessagesText != null)
        {
            pendingMessagesText.text = $"待发送: {pendingCount}";
        }

        if (statusIndicator != null)
        {
            statusIndicator.color = isConnected ? connectedColor : disconnectedColor;
        }
    }

    private void OnConnected()
    {
        Debug.Log("ConnectionStatusUI: Connected");
        UpdateStatusDisplay();
    }

    private void OnDisconnected()
    {
        Debug.Log("ConnectionStatusUI: Disconnected");
        if (statusIndicator != null)
        {
            statusIndicator.color = connectingColor;
        }
        if (statusText != null)
        {
            statusText.text = "重连中...";
        }
    }

    private void OnConnectionError(string error)
    {
        Debug.LogError($"Connection error: {error}");
        if (statusText != null)
        {
            statusText.text = $"连接错误";
        }
    }

    private async void OnReconnectClicked()
    {
        if (MQTTManager.Instance != null && !MQTTManager.Instance.IsConnected)
        {
            if (statusText != null)
            {
                statusText.text = "手动重连...";
            }
            if (statusIndicator != null)
            {
                statusIndicator.color = connectingColor;
            }
        }
    }

    private void OnDestroy()
    {
        if (MQTTManager.Instance != null)
        {
            MQTTManager.Instance.OnConnected -= OnConnected;
            MQTTManager.Instance.OnDisconnected -= OnDisconnected;
            MQTTManager.Instance.OnConnectionError -= OnConnectionError;
        }
    }
}
