import BaseSerializer from "$/components/classes/BaseSerializer";
import {IUser} from "$/types/Serializers.ts";

export default class UsersSerializer extends BaseSerializer<IUser> {
    map = {
        _is: "is_active",
        _type: "is_superuser",
    }
}