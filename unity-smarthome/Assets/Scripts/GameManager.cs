using UnityEngine;

public class GameManager : MonoBehaviour
{
    public static GameManager Instance { get; private set; }

    private void Awake()
    {
        if (Instance == null)
        {
            Instance = this;
            DontDestroyOnLoad(gameObject);
            InitializeGame();
        }
        else
        {
            Destroy(gameObject);
        }
    }

    private void InitializeGame()
    {
        if (FindObjectOfType<MQTTManager>() == null)
        {
            GameObject mqttObj = new GameObject("MQTTManager");
            mqttObj.AddComponent<MQTTManager>();
        }

        if (FindObjectOfType<HouseBuilder>() == null)
        {
            GameObject houseObj = new GameObject("HouseBuilder");
            houseObj.AddComponent<HouseBuilder>();
        }

        if (Camera.main != null && Camera.main.GetComponent<CameraController>() == null)
        {
            Camera.main.gameObject.AddComponent<CameraController>();
        }
    }
}
