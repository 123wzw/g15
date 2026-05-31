using UnityEngine;

public class LightDevice : DeviceBase
{
    public Light targetLight;
    public Renderer lightBulbRenderer;
    public Color onColor = Color.white;
    public Color offColor = Color.gray;
    public float onIntensity = 1f;
    public float offIntensity = 0f;

    protected override void ProcessCommand(string payload)
    {
        try
        {
            var data = JsonUtility.FromJson<LightCommand>(payload);
            if (!string.IsNullOrEmpty(data.status))
            {
                currentStatus = data.status;
                UpdateVisuals();
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"Error processing light command: {e.Message}");
        }
    }

    protected override void UpdateVisuals()
    {
        bool isOn = currentStatus == "on";

        if (targetLight != null)
        {
            targetLight.enabled = isOn;
            targetLight.intensity = isOn ? onIntensity : offIntensity;
        }

        if (lightBulbRenderer != null)
        {
            lightBulbRenderer.material.color = isOn ? onColor : offColor;
            lightBulbRenderer.material.EnableKeyword("_EMISSION");
            lightBulbRenderer.material.SetColor("_EmissionColor", isOn ? onColor * 0.5f : Color.black);
        }
    }

    private void OnMouseDown()
    {
        ToggleDevice();
    }

    [System.Serializable]
    private class LightCommand
    {
        public string status;
    }
}
