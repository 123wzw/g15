using UnityEngine;

public class ACDevice : DeviceBase
{
    public GameObject acUnit;
    public ParticleSystem windParticles;
    public Renderer displayRenderer;
    public TextMesh temperatureDisplay;

    public float currentTemperature = 24f;
    public float minTemperature = 16f;
    public float maxTemperature = 30f;

    public Color onColor = Color.cyan;
    public Color offColor = Color.gray;

    protected override void ProcessCommand(string payload)
    {
        try
        {
            var data = JsonUtility.FromJson<ACCommand>(payload);
            if (!string.IsNullOrEmpty(data.status))
            {
                currentStatus = data.status;
            }
            if (data.temperature > 0)
            {
                currentTemperature = Mathf.Clamp(data.temperature, minTemperature, maxTemperature);
            }
            UpdateVisuals();
        }
        catch (System.Exception e)
        {
            Debug.LogError($"Error processing AC command: {e.Message}");
        }
    }

    protected override void UpdateVisuals()
    {
        bool isOn = currentStatus == "on";

        if (windParticles != null)
        {
            if (isOn)
            {
                windParticles.Play();
            }
            else
            {
                windParticles.Stop();
            }
        }

        if (displayRenderer != null)
        {
            displayRenderer.material.color = isOn ? onColor : offColor;
            displayRenderer.material.EnableKeyword("_EMISSION");
            displayRenderer.material.SetColor("_EmissionColor", isOn ? onColor * 0.3f : Color.black);
        }

        if (temperatureDisplay != null)
        {
            temperatureDisplay.text = isOn ? $"{currentTemperature:F0}°" : "--";
            temperatureDisplay.color = isOn ? onColor : offColor;
        }
    }

    protected override void PublishStatus()
    {
        if (MQTTManager.Instance != null)
        {
            string statusJson = $"{{\"status\":\"{currentStatus}\",\"temperature\":{currentTemperature}}}";
            MQTTManager.Instance.Publish(deviceId, statusJson);
        }
    }

    private void OnMouseDown()
    {
        ToggleDevice();
    }

    public void IncreaseTemperature()
    {
        if (currentStatus == "on")
        {
            currentTemperature = Mathf.Min(currentTemperature + 1, maxTemperature);
            UpdateVisuals();
            PublishStatus();
        }
    }

    public void DecreaseTemperature()
    {
        if (currentStatus == "on")
        {
            currentTemperature = Mathf.Max(currentTemperature - 1, minTemperature);
            UpdateVisuals();
            PublishStatus();
        }
    }

    [System.Serializable]
    private class ACCommand
    {
        public string status;
        public float temperature;
    }
}
