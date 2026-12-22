
import { ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class PrivilegesDto {
  [key: string]: string[];
}

class RolesDto {
  [key: string]: string[];
}

export class UserPrivilegeRoleDto {
  @ValidateNested()
  @Type(() => PrivilegesDto)
  privileges: PrivilegesDto;

  @ValidateNested()
  @Type(() => RolesDto)
  roles: RolesDto;
}
