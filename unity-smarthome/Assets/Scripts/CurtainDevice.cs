using UnityEngine;

public class CurtainDevice : DeviceBase
{
    public Transform leftCurtain;
    public Transform rightCurtain;

    public float openPositionLeft = -2f;
    public float closedPositionLeft = 0f;
    public float openPositionRight = 2f;
    public float closedPositionRight = 0f;

    public float currentPosition = 0f;
    public float animationSpeed = 2f;

    private float targetPosition = 0f;

    protected override void ProcessCommand(string payload)
    {
        try
        {
            var data = JsonUtility.FromJson<CurtainCommand>(payload);
            if (!string.IsNullOrEmpty(data.status))
            {
                currentStatus = data.status;
                targetPosition = currentStatus == "on" ? 100f : 0f;
            }
            if (data.position >= 0 && data.position <= 100)
            {
                currentPosition = data.position;
                targetPosition = data.position;
                currentStatus = data.position > 0 ? "on" : "off";
            }
        }
        catch (System.Exception e)
        {
            Debug.LogError($"Error processing curtain command: {e.Message}");
        }
    }

    protected override void UpdateVisuals()
    {
        float t = currentPosition / 100f;

        if (leftCurtain != null)
        {
            Vector3 pos = leftCurtain.localPosition;
            pos.x = Mathf.Lerp(closedPositionLeft, openPositionLeft, t);
            leftCurtain.localPosition = pos;
        }

        if (rightCurtain != null)
        {
            Vector3 pos = rightCurtain.localPosition;
            pos.x = Mathf.Lerp(closedPositionRight, openPositionRight, t);
            rightCurtain.localPosition = pos;
        }
    }

    private void Update()
    {
        if (Mathf.Abs(currentPosition - targetPosition) > 0.1f)
        {
            currentPosition = Mathf.MoveTowards(currentPosition, targetPosition, animationSpeed * Time.deltaTime * 10f);
            UpdateVisuals();
        }
    }

    protected override void PublishStatus()
    {
        if (MQTTManager.Instance != null)
        {
            string statusJson = $"{{\"status\":\"{currentStatus}\",\"position\":{currentPosition:F0}}}";
            MQTTManager.Instance.Publish(deviceId, statusJson);
        }
    }

    private void OnMouseDown()
    {
        ToggleDevice();
    }

    public override void ToggleDevice()
    {
        base.ToggleDevice();
        targetPosition = currentStatus == "on" ? 100f : 0f;
    }

    [System.Serializable]
    private class CurtainCommand
    {
        public string status;
        public float position = -1;
    }
}
