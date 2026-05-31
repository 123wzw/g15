using UnityEngine;

public class HouseBuilder : MonoBehaviour
{
    public Material wallMaterial;
    public Material floorMaterial;
    public Material windowMaterial;

    private void Start()
    {
        BuildHouse();
    }

    private void BuildHouse()
    {
        CreateFloor();
        CreateWalls();
        CreateRooms();
        CreateFurniture();
        CreateDevices();
        SetupCamera();
    }

    private void CreateFloor()
    {
        GameObject floor = GameObject.CreatePrimitive(PrimitiveType.Plane);
        floor.name = "Floor";
        floor.transform.position = Vector3.zero;
        floor.transform.localScale = new Vector3(3, 1, 3);
        floor.GetComponent<Renderer>().material = floorMaterial;
    }

    private void CreateWalls()
    {
        CreateWall(new Vector3(0, 2.5f, 15), new Vector3(30, 5, 0.5f));
        CreateWall(new Vector3(0, 2.5f, -15), new Vector3(30, 5, 0.5f));
        CreateWall(new Vector3(15, 2.5f, 0), new Vector3(0.5f, 5, 30));
        CreateWall(new Vector3(-15, 2.5f, 0), new Vector3(0.5f, 5, 30));

        CreateWall(new Vector3(-5, 2.5f, 0), new Vector3(0.3f, 5, 30));
        CreateWall(new Vector3(5, 2.5f, 0), new Vector3(0.3f, 5, 30));
    }

    private void CreateWall(Vector3 position, Vector3 scale)
    {
        GameObject wall = GameObject.CreatePrimitive(PrimitiveType.Cube);
        wall.name = "Wall";
        wall.transform.position = position;
        wall.transform.localScale = scale;
        wall.GetComponent<Renderer>().material = wallMaterial;
    }

    private void CreateRooms()
    {
        CreateRoomLabel("客厅", new Vector3(-10, 4f, 0));
        CreateRoomLabel("厨房", new Vector3(0, 4f, 0));
        CreateRoomLabel("卧室", new Vector3(10, 4f, 0));
    }

    private void CreateRoomLabel(string name, Vector3 position)
    {
        GameObject label = new GameObject($"RoomLabel_{name}");
        label.transform.position = position;
        TextMesh textMesh = label.AddComponent<TextMesh>();
        textMesh.text = name;
        textMesh.fontSize = 60;
        textMesh.color = Color.white;
        textMesh.anchor = TextAnchor.MiddleCenter;
        textMesh.alignment = TextAlignment.Center;
        label.transform.localScale = Vector3.one * 0.1f;
    }

    private void CreateFurniture()
    {
        CreateSofa(new Vector3(-10, 0.5f, 5));
        CreateTable(new Vector3(0, 0.4f, 0));
        CreateBed(new Vector3(10, 0.3f, 5));
    }

    private void CreateSofa(Vector3 position)
    {
        GameObject sofa = GameObject.CreatePrimitive(PrimitiveType.Cube);
        sofa.name = "Sofa";
        sofa.transform.position = position;
        sofa.transform.localScale = new Vector3(4, 1, 2);
        sofa.GetComponent<Renderer>().material.color = new Color(0.5f, 0.3f, 0.2f);
    }

    private void CreateTable(Vector3 position)
    {
        GameObject table = GameObject.CreatePrimitive(PrimitiveType.Cube);
        table.name = "KitchenTable";
        table.transform.position = position;
        table.transform.localScale = new Vector3(3, 0.8f, 1.5f);
        table.GetComponent<Renderer>().material.color = new Color(0.8f, 0.6f, 0.4f);
    }

    private void CreateBed(Vector3 position)
    {
        GameObject bed = GameObject.CreatePrimitive(PrimitiveType.Cube);
        bed.name = "Bed";
        bed.transform.position = position;
        bed.transform.localScale = new Vector3(3, 0.6f, 4);
        bed.GetComponent<Renderer>().material.color = new Color(0.9f, 0.8f, 0.7f);
    }

    private void CreateDevices()
    {
        CreateLight("livingroom_light", "客厅灯", "livingroom", new Vector3(-10, 4.5f, 0));
        CreateLight("kitchen_light", "厨房灯", "kitchen", new Vector3(0, 4.5f, 0));
        CreateLight("bedroom_light", "卧室灯", "bedroom", new Vector3(10, 4.5f, 0));

        CreateAC("livingroom_ac", "客厅空调", "livingroom", new Vector3(-14, 3f, 8));
        CreateAC("kitchen_ac", "厨房空调", "kitchen", new Vector3(1, 3f, 14));
        CreateAC("bedroom_ac", "卧室空调", "bedroom", new Vector3(14, 3f, 8));

        CreateCurtain("livingroom_curtain", "客厅窗帘", "livingroom", new Vector3(-10, 2.5f, 14.5f));
        CreateCurtain("kitchen_curtain", "厨房窗帘", "kitchen", new Vector3(0, 2.5f, -14.5f));
        CreateCurtain("bedroom_curtain", "卧室窗帘", "bedroom", new Vector3(10, 2.5f, 14.5f));
    }

    private void CreateLight(string id, string name, string room, Vector3 position)
    {
        GameObject lightObj = new GameObject(name);
        lightObj.transform.position = position;

        GameObject bulb = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        bulb.name = "Bulb";
        bulb.transform.SetParent(lightObj.transform);
        bulb.transform.localPosition = Vector3.zero;
        bulb.transform.localScale = Vector3.one * 0.3f;

        Light lightComp = lightObj.AddComponent<Light>();
        lightComp.type = LightType.Point;
        lightComp.range = 8f;
        lightComp.intensity = 0f;
        lightComp.enabled = false;

        LightDevice lightDevice = lightObj.AddComponent<LightDevice>();
        lightDevice.deviceId = id;
        lightDevice.deviceName = name;
        lightDevice.room = room;
        lightDevice.targetLight = lightComp;
        lightDevice.lightBulbRenderer = bulb.GetComponent<Renderer>();

        GameObject fixture = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        fixture.transform.SetParent(lightObj.transform);
        fixture.transform.localPosition = new Vector3(0, 0.3f, 0);
        fixture.transform.localScale = new Vector3(0.15f, 0.2f, 0.15f);
        fixture.GetComponent<Renderer>().material.color = Color.gray;
    }

    private void CreateAC(string id, string name, string room, Vector3 position)
    {
        GameObject acObj = new GameObject(name);
        acObj.transform.position = position;

        GameObject body = GameObject.CreatePrimitive(PrimitiveType.Cube);
        body.name = "Body";
        body.transform.SetParent(acObj.transform);
        body.transform.localPosition = Vector3.zero;
        body.transform.localScale = new Vector3(2, 0.8f, 0.3f);
        body.GetComponent<Renderer>().material.color = Color.white;

        GameObject display = GameObject.CreatePrimitive(PrimitiveType.Cube);
        display.name = "Display";
        display.transform.SetParent(acObj.transform);
        display.transform.localPosition = new Vector3(0, 0, 0.16f);
        display.transform.localScale = new Vector3(0.5f, 0.25f, 0.02f);
        Renderer displayRenderer = display.GetComponent<Renderer>();
        displayRenderer.material.color = Color.gray;
        displayRenderer.material.EnableKeyword("_EMISSION");

        GameObject displayText = new GameObject("TemperatureDisplay");
        displayText.transform.SetParent(acObj.transform);
        displayText.transform.localPosition = new Vector3(0, 0, 0.2f);
        TextMesh textMesh = displayText.AddComponent<TextMesh>();
        textMesh.text = "--";
        textMesh.fontSize = 24;
        textMesh.color = Color.gray;
        textMesh.anchor = TextAnchor.MiddleCenter;
        displayText.transform.localScale = Vector3.one * 0.05f;

        ParticleSystem particles = acObj.AddComponent<ParticleSystem>();
        var main = particles.main;
        main.startSpeed = 2f;
        main.startSize = 0.1f;
        main.startColor = new Color(0.8f, 0.9f, 1f, 0.5f);
        main.loop = true;
        var emission = particles.emission;
        emission.rateOverTime = 20;
        var shape = particles.shape;
        shape.shapeType = ParticleSystemShapeType.Box;
        shape.scale = new Vector3(1.5f, 0.1f, 0.1f);
        particles.Stop();

        ACDevice acDevice = acObj.AddComponent<ACDevice>();
        acDevice.deviceId = id;
        acDevice.deviceName = name;
        acDevice.room = room;
        acDevice.acUnit = acObj;
        acDevice.windParticles = particles;
        acDevice.displayRenderer = displayRenderer;
        acDevice.temperatureDisplay = textMesh;

        Collider collider = body.GetComponent<Collider>();
        if (collider == null)
        {
            body.AddComponent<BoxCollider>();
        }
    }

    private void CreateCurtain(string id, string name, string room, Vector3 position)
    {
        GameObject curtainObj = new GameObject(name);
        curtainObj.transform.position = position;

        GameObject leftCurtain = GameObject.CreatePrimitive(PrimitiveType.Cube);
        leftCurtain.name = "LeftCurtain";
        leftCurtain.transform.SetParent(curtainObj.transform);
        leftCurtain.transform.localPosition = new Vector3(-1f, 0, 0);
        leftCurtain.transform.localScale = new Vector3(1.8f, 4f, 0.1f);
        leftCurtain.GetComponent<Renderer>().material.color = new Color(0.8f, 0.7f, 0.6f);

        GameObject rightCurtain = GameObject.CreatePrimitive(PrimitiveType.Cube);
        rightCurtain.name = "RightCurtain";
        rightCurtain.transform.SetParent(curtainObj.transform);
        rightCurtain.transform.localPosition = new Vector3(1f, 0, 0);
        rightCurtain.transform.localScale = new Vector3(1.8f, 4f, 0.1f);
        rightCurtain.GetComponent<Renderer>().material.color = new Color(0.8f, 0.7f, 0.6f);

        GameObject rod = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        rod.transform.SetParent(curtainObj.transform);
        rod.transform.localPosition = new Vector3(0, 2.2f, 0);
        rod.transform.localScale = new Vector3(0.05f, 2.2f, 0.05f);
        rod.transform.Rotate(0, 0, 90);
        rod.GetComponent<Renderer>().material.color = Color.gray;

        CurtainDevice curtainDevice = curtainObj.AddComponent<CurtainDevice>();
        curtainDevice.deviceId = id;
        curtainDevice.deviceName = name;
        curtainDevice.room = room;
        curtainDevice.leftCurtain = leftCurtain.transform;
        curtainDevice.rightCurtain = rightCurtain.transform;
        curtainDevice.openPositionLeft = -2.8f;
        curtainDevice.closedPositionLeft = -1f;
        curtainDevice.openPositionRight = 2.8f;
        curtainDevice.closedPositionRight = 1f;

        leftCurtain.AddComponent<BoxCollider>();
        rightCurtain.AddComponent<BoxCollider>();
    }

    private void SetupCamera()
    {
        Camera mainCamera = Camera.main;
        if (mainCamera != null)
        {
            mainCamera.transform.position = new Vector3(0, 12f, -18f);
            mainCamera.transform.LookAt(new Vector3(0, 0, 0));
        }
    }
}
