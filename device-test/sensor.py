"""A make-believe heart-rate sensor on the Android emulator's virtual radio (netsim), with Google's Bumble.

  python sensor.py "fenix 8 Pro" C0:FF:EE:00:00:01 control/fenix.json

The control file says what it does, and may change at any time:
  {"on": true, "bpm": 92, "contact": true}
on: false stops announcing and hangs up, like a watch whose broadcast ends.
"""

import asyncio
import json
import logging
import pathlib
import sys

from bumble import hci
from bumble.core import UUID, AdvertisingData
from bumble.device import Device
from bumble.gatt import Characteristic, Service
from bumble.hci import Address
from bumble.transport import open_transport

HEART_RATE = UUID.from_16_bits(0x180D)
MEASUREMENT = UUID.from_16_bits(0x2A37)

log = logging.getLogger("sensor")


def read(path: pathlib.Path) -> dict:
    try:
        return {"on": True, "bpm": 92, "contact": True, **json.loads(path.read_text())}
    except (OSError, ValueError):
        return {"on": True, "bpm": 92, "contact": True}


async def main(name: str, address: str, control: pathlib.Path) -> None:
    async with await open_transport("android-netsim") as radio:
        device = Device.with_hci(name, Address(address), radio.source, radio.sink)
        measurement = Characteristic(MEASUREMENT, Characteristic.Properties.NOTIFY, Characteristic.Permissions(0), b"")
        device.add_service(Service(HEART_RATE, [measurement]))
        links = {}

        def connected(link) -> None:
            links[link.handle] = link
            log.info("connected: %s", link.peer_address)

            def gone(reason) -> None:
                links.pop(link.handle, None)
                log.info("disconnected: %s", reason)

            link.on("disconnection", gone)

        device.on("connection", connected)
        await device.power_on()
        announcement = bytes(
            AdvertisingData(
                [
                    (AdvertisingData.FLAGS, bytes([0x06])),
                    (AdvertisingData.COMPLETE_LIST_OF_16_BIT_SERVICE_CLASS_UUIDS, bytes(HEART_RATE)),
                ]
            )
        )
        # The name comes in the answer to a scan, as with most sensors.
        answer = bytes(AdvertisingData([(AdvertisingData.COMPLETE_LOCAL_NAME, name.encode())]))
        announcing = sending = False
        while True:
            want = read(control)
            wanted = any(any(v) for subs in device.gatt_server.subscribers.values() for v in subs.values())
            if wanted != sending:
                sending = wanted
                log.info("updates %s", "on" if sending else "off")
            if want["on"] and not links and not announcing:
                await device.start_advertising(
                    advertising_data=announcement,
                    scan_response_data=answer,
                    advertising_interval_min=100,
                    advertising_interval_max=100,
                )
                announcing = True
                log.info("announcing as %r", name)
            elif announcing and (links or not want["on"]):
                # Connecting ends the announcement by itself.
                if not links:
                    await device.stop_advertising()
                announcing = False
            if not want["on"]:
                for link in list(links.values()):
                    await link.disconnect(hci.HCI_REMOTE_USER_TERMINATED_CONNECTION_ERROR)
            elif sending:
                flags = 0x06 if want["contact"] else 0x04
                await device.notify_subscribers(measurement, bytes([flags, want["bpm"]]))
            await asyncio.sleep(1)


if __name__ == "__main__":
    logging.basicConfig(level="INFO", format="%(asctime)s %(levelname)s %(name)s: %(message)s", stream=sys.stdout)
    asyncio.run(main(sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])))
