import BaseSerializer from "./BaseSerializer";
import {IUser} from "../../types/Serializers";

export default class UsersSerializer extends BaseSerializer<IUser> {
    map = {
        _is: "is_active",
        _type: "is_superuser",
    }
}