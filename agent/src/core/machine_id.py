import os
import uuid
import platform

def get_or_create_machine_id():
    """
    Get persistent machine ID
    Creates a unique ID based on hardware and stores it
    """
    id_file = os.path.join(os.path.expanduser('~'), '.windows_monitor_id')
    
    # Try to read existing ID
    if os.path.exists(id_file):
        try:
            with open(id_file, 'r') as f:
                machine_id = f.read().strip()
                if machine_id:
                    return machine_id
        except:
            pass
    
    # Generate new ID based on hardware UUID or create random
    try:
        # Try to get hardware UUID (more reliable)
        if platform.system() == 'Windows':
            import subprocess
            result = subprocess.run(
                ['wmic', 'csproduct', 'get', 'UUID'],
                capture_output=True,
                text=True,
                timeout=5
            )
            lines = result.stdout.strip().split('\n')
            if len(lines) > 1:
                hw_uuid = lines[1].strip()
                if hw_uuid and hw_uuid != 'UUID':
                    machine_id = hw_uuid
                else:
                    machine_id = str(uuid.uuid4())
            else:
                machine_id = str(uuid.uuid4())
        else:
            machine_id = str(uuid.uuid4())
    except:
        machine_id = str(uuid.uuid4())
    
    # Save the ID
    try:
        with open(id_file, 'w') as f:
            f.write(machine_id)
    except:
        pass
    
    return machine_id
