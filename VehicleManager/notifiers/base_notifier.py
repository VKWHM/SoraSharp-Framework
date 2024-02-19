import time
from abc import ABCMeta, abstractmethod
from queue import Queue
from threading import Event, Lock, Thread

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


class BaseNotifier(Thread, metaclass=ABCMeta):
    """
    BaseNotifier is a subclass of Thread that provides a base for creating notifiers.
    It manages a group of notifications and provides methods for setting and getting notifications.
    """
    def __init__(self, group_name: str):
        """
        Initialize the BaseNotifier instance.

        Args:
            group_name (str): The name of the group to which notifications will be sent.
        """
        super().__init__()
        self.daemon = True
        self.group_name = group_name
        self.__objects = {}  # type: ignore
        self._stop_event = Event()
        self._lock = Lock()
        self._queue = Queue()  # type: ignore
        self._channel_layer = get_channel_layer()

    def run(self):
        """
        Run the notifier thread. This method is called when the thread's start() method is called.
        """
        while not self._stop_event.is_set():
            with self._lock:
                while not self._queue.empty():
                    name, value = self._queue.get()
                    self.__objects[name] = value
                self._notify(self.__objects)
            self._readiness_notifier()
            time.sleep(.7)
        else:
            self._notify_close()

    @async_to_sync
    async def _notify_close(self):
        await self._channel_layer.group_send(self.group_name, {
            'type': 'terminate',
        })

    def stop(self):
        """
        Stop the notifier thread.
        """
        self._stop_event.set()
        self.join()

    @async_to_sync
    async def _notify(self, content):

        await self._channel_layer.group_send(self.group_name, {
            "type": 'notifier',
            "text": content
        })

    def set(self, name, value, notify=False):
        """
        Set a notification.

        Args:
            name: The name of the notification.
            value: The value of the notification.
            notify (bool): Whether to immediately notify the group of the new notification.
        """
        self._queue.put((name, value))
        if notify:
            self._notify({name: value})

    def get(self, name):
        """
        Get a notification.

        Args:
            name: The name of the notification.

        Returns:
            The value of the notification, or None if the notification does not exist.
        """
        with self._lock:
            return self.__objects.get(name, None)

    @abstractmethod
    def _readiness_notifier(self):
        raise NotImplementedError('Subclasses must implement this method')
